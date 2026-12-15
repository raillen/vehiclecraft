# Módulo `suspension` (v1, implementado)

Namespace `suspension.*` · Versão 1 · Estado: implementado na Fase 2 do plano (12/12/2026); sem geometria, material, peça nem socket · Código: `src/model/modules/suspension.ts` e `src/model/physics/suspension.ts` · Decisão: [ADR-21](../../decisoes/adr-21-fisica-por-carro.md) · Plano: [PHYSICS_PLAN](../../PHYSICS_PLAN.md) · Procedimento: skill `.agents/skills/vehicle-module-authoring`.

## Escopo

**Resposta curta:** o `suspension` guarda as escolhas de suspensão (tipo por eixo, classe de curso, frequência de rodagem, amortecimento) e entrega os **números físicos por eixo**: rigidez, amortecimento, curso, ângulos de direção e esterço de Ackermann. Não desenha nada.

- Fornece, por eixo: taxa na roda, amortecimento, curso de compressão (jounce) e de extensão (rebound), vão de arco, caster, inclinação do pino mestre (KPI), camber, toe e esterço interno e externo.
- Consumidor previsto: `ground.car` (o módulo não o conhece; ADR-01). Os eixos chegam como entrada (`AxleSocket`), vindos da família.
- Fora de escopo: simulação multicorpo, geometria de braços e buchas, barras estabilizadoras, centro de rolagem, pushrod de corrida.
- **Sem geometria nesta versão.** A suspensão não aparece na malha; o `wheel-set` continua dono do pivô `steer` e do `spin`. Desde o [ADR-29](../../decisoes/adr-29-suspensao-visivel.md) (15/12/2026), o Dirigir inclina a carroceria inteira com a rigidez, o ζ e o `visualJounceMillimeters` deste módulo, que agora vai no resumo `metadata.physics.suspension`.

## Referências

- [Dossiê de física, §3.1 a §3.6](../../research/fisica-veicular.md#3-suspensão): tipos, ângulos, curso e vão do arco, mola e amortecedor, resolução do conflito de rigidez, escala de massa.
- [Dossiê de pesquisa, D.4 e §2.3](../../research/dossie-pesquisa.md): ângulos e curso por classe; tipos de suspensão.
- [Faixas de conferência externas, seção 5](../../research/referencias-fisica-externas.md#5-faixas-para-conferir-os-nossos-números) e [armadilhas da seção 6](../../research/referencias-fisica-externas.md#6-armadilhas-que-valem-para-a-nossa-fase-4) (item 10: ζ calculado com a taxa errada).

## Schema (`suspension.*`)

| Chave | Tipo | Opções / limites | Default | Random |
| --- | --- | --- | --- | --- |
| `suspension.frontType` | part | macpherson, double-wishbone, multi-link, solid-axle, torsion-beam | macpherson | weighted ⚠️ (4 · 1 · 0,5 · 0,2 · 0) |
| `suspension.rearType` | part | macpherson, double-wishbone, multi-link, solid-axle, torsion-beam | torsion-beam ⚠️ | weighted ⚠️ (0,5 · 0,5 · 2 · 1 · 3) |
| `suspension.travelClass` | part | sport, hatch-sedan, suv, pickup | hatch-sedan | weighted (1 · 3 · 1 · 1) |
| `suspension.rideFrequencyHertz` | float | 1,0–2,5 Hz (passo 0,05) | 1,5 ⚠️ | triangular |
| `suspension.dampingRatio` | float | 0,20–0,70 (passo 0,01) | 0,31 ⚠️ | triangular |

- **Os três `part`** são grades de cards com miniatura (ou ícone SVG), nunca dropdown. Sem peça gerada para mostrar, os cards usam apenas ícones SVG (`suspension-*` compartilhado pelos dois eixos e `travel-*` para a classe de curso; `previewTags` vazio). Rótulos em português: MacPherson, Duplo A, Multi-link, Eixo rígido, Eixo de torção; Esportivo, Hatch/sedã, SUV, Picape.
- **`frontType` e `rearType`** são chaves separadas porque os dois eixos quase nunca coincidem (MacPherson na frente, eixo de torção atrás, no hatch pequeno). Os padrões e os pesos do sorteio são ⚠️ (`design-range`); a família estreita as opções por override (em `ground.car`, `frontType` exclui `torsion-beam` por `allowedChoices`, e `travelClass` usa `randomWeightsWhen` por carroceria — só estreita; ADR-01). `pushrod` (corrida) fica fora: é interno, sem aparência.
- **`suspension.travelClass`** escolhe a faixa de curso e os ângulos iniciais da tabela abaixo. Não é a classe de massa (essa vem do consumidor).
- **`rideFrequencyHertz`** e **`dampingRatio`** são sliders. Os limites do schema são largos de propósito (o módulo serve de caminhão a carro de corrida); a **faixa de rua** 1,35–1,6 Hz e ζ 0,30–0,32 é `design-range` e fica nos presets e nos testes de aceite, não no schema (lacuna 6).
- **Sem chave de altura de rodagem.** A altura vem da família (em `ground.car`, `car.groundClearanceMeters`) e entra na derivação como **entrada**, como o vão visual. Decisão abaixo.
- Cada chave leva `label` e `description` em português, `unit` (onde couber), `group`, `affects: 'metadata'` (nenhuma altera peça nem material) e `subSeedComponent` (`suspension:<componente>`). Na **Fase 5** (13/12/2026), as cinco chaves saíram do grupo provisório `powertrain` para **`chassis` ("Chassi e Suspensão")**, exibido na aba **Chassi** com faixas recomendadas por estilo calculadas na família (`ground.car`).

## Valores derivados

A derivação **não vive no módulo**: ela fica em `src/model/physics/suspension.ts` (implementada na Fase 2). A função `deriveSuspension({ ... })` recebe tudo por objeto nomeado (massa suspensa por roda vinda da massa da Fase 1, frequência, ζ, classe de curso, bitola, entre-eixos, se esterça, esterço interno máximo, raio do pneu e vão visual do arco em mm) e **não lê chave de família** nem de outro módulo.

| Valor | Fórmula | Procedência |
| --- | --- | --- |
| Massa suspensa por roda `m` | carga estática do eixo ÷ 2 (`massKilograms × fração do eixo ÷ 2`) | `derived` |
| Taxa de rodagem `kr` | `m·(2π·f)²`, com `f = suspension.rideFrequencyHertz` | `derived` 🔢 |
| `springRateNewtonsPerMeter` (taxa na roda, *wheel rate*) | `kw = kr` na v1 | `derived`, atalho abaixo |
| `dampingNewtonSecondsPerMeter` | `c = 2ζ·√(kr·m)`, com `ζ = suspension.dampingRatio` | `derived` 🔢 |
| `staticDeflectionMillimeters` | `δ = g/(2π·f)²` (`g = 9,81 m/s²`, convertido a mm) | `derived` 🔢 |
| `totalTravelMillimeters`, `jounceTravelMillimeters`, `reboundTravelMillimeters` | ponto médio da faixa da classe; **65 %** jounce e **35 %** rebound (curso **físico**) | `dossie` (curso e porcentagens) |
| `visualJounceMillimeters` | `min(jounce físico, vão + 10 − 5)` (achatamento 10 mm, margem 5 mm; decisão da lacuna 11) | `design-range` ⚠️ |
| `archGapMillimeters` | entrada da família (o vão **visual**) | `derived` (passa direto) |
| Ângulos (`casterDegrees`, `kingpinInclinationDegrees`, `camberDegrees`, `toeMillimeters`) | ponto médio de caster e KPI por classe; camber −0,5° (−1,5° no esportivo); toe 1 mm convergente | `design-range` ⚠️ |
| `mechanicalTrailMillimeters` | `t = r·tan(caster)` (em mm); `r = 0,316 m`, caster 4° → 22,1 mm | `derived` 🔢 |
| Esterço externo (`steer.outerMaxSteerDegrees`) | Ackermann 100 %: `cot δext − cot δint = bitola/entre-eixos` (só no eixo que esterça; 0 → 0) | `derived` 🔢 |

- **Rigidez (decisão de 12/12/2026).** `k` vem da frequência de rodagem, não de "deflexão = 25–35 % do curso". O contrato carrega a **taxa na roda**; a mola real (`wheelRate / motionRatio²`) é só documental. Conferência: para 300 kg, `f` = 1,2–1,5 Hz dá 17,1–26,6 kN/m (o D.4 diz 18–25 kN/m). Exemplo conferido: 300 kg, `f` = 1,2 Hz → `k = 17,05 kN/m`, `δ = 173 mm`; com ζ = 0,3, `c = 1.357 N·s/m`.
- **Atalho (pneu em série).** A taxa de rodagem completa é `1/kr = 1/kw + 1/kt`, com `kt` a rigidez vertical do pneu. Não há fonte para `kt`. Na v1 vale `kw = kr`: `shortcut: pneu infinitamente rígido, trocar quando houver fonte de rigidez vertical do pneu`. Quando `kt` existir, a taxa na roda sobe e o ζ **continua usando `kr`**, nunca `kw` (armadilha 10 das referências externas).
- **Massa não suspensa ignorada** na v1: `shortcut: roda, freio e eixo contados como massa suspensa, trocar se a sensação pedir`.
- **Escala de massa.** Sempre derivar `k` da massa do carro e validar por teste de assentamento (a compressão estática bate com `δ`), nunca copiar rigidez de demo com chassi de 80–150 kg.
- **Um só ζ** na v1. Compressão e retorno separados (KinetiForge usa 0,4 e 0,6) ficam como evolução.

### Curso e ângulos por classe

Curso total e vão de projeto vêm do D.4 (✅ para o curso; ⚠️ para o vão). Os ângulos iniciais são ⚠️ `design-range`; medidos da vertical.

| `travelClass` | Curso total (mm) | Vão de projeto ⚠️ (mm) | Caster · KPI ⚠️ |
| --- | --- | --- | --- |
| `sport` | 51–102 | 20–30 (rebaixado 5–15) | 5–7° · 7–10° (tração traseira) |
| `hatch-sedan` | 76–127 (compacto 100–150) | 30–45 | 3–5° · 8–12° (tração dianteira) |
| `suv` | 150–180 | 40–60 | 3–5° · 9–13° |
| `pickup` | 200–250 | 40–60 | 2–4° · 10–14° |

Camber −1,5° a +1° (esporte até −3°) e toe até 3 mm valem para todas as classes ✅.

### Esterço (Ackermann)

- `cot δext − cot δint = bitola/entre-eixos`. Exemplo conferido: 35° interno, bitola 1,55 m, entre-eixos 2,48 m (razão 0,625) → `cot 35° = 1,428`, `cot δext = 2,053`, **δext = 26,0°**.
- O `maxSteerDegrees` do `AxleSocket` passa a valer como o esterço **interno** (`innerMaxSteerDegrees`), mantendo o nome do campo; o externo sai da conta. Os três pontos que antes repetiam a constante agora vêm de uma **fonte única** (`CAR_MAX_STEER_DEGREES = 35` na família, propagada pelo pivô `wheel.<eixo>.<lado>.steer` para `drive-physics.ts` e `animation.ts`/`drive-motion.ts`).
- Ackermann **geométrico a 100 %** na v1. Repositórios externos usam 60–80 %; isso fica como evolução, não como chave desta versão.

### Vão de arco e aviso `CAR_SUSPENSION_ARCH_CLASH`

- **Decisão local (12/12/2026 — lacuna 11 / opção b):** com `visualJounceMillimeters = min(jounce físico, vão + 10 − 5)`, o curso visual na tela nunca atravessa a borda do arco. Por isso `CAR_SUSPENSION_ARCH_CLASH` (na família `ground.car`, severidade `warning`, `path = parameters.car.archClearanceMm`, `relatedPaths = ['car.archClearanceMm', 'suspension.travelClass']`) confere se a folga deixa a roda se mexer na tela o quanto a classe pede: dispara quando `car.archClearanceMm` fica abaixo do mínimo do "vão de projeto" da classe (`sport` 20 mm, `hatch-sedan` 30 mm, `suv` 40 mm, `pickup` 40 mm; ⚠️ `design-range`).
- Folga radial mínima regulatória ≥ 10 mm (Europa) e ≥ 5 mm (Japão e EUA) ✅. O vão que a regra confere é `car.archClearanceMm` (padrão 32 mm no schema e em todos os 29 presets, então nenhum preset dispara o aviso). A constante morta `ARCH_CLEARANCE_METERS` em `layout.ts` foi removida na Fase 2. Desde a Fase 4a (13/12/2026), frequência, razão de amortecimento, taxa na roda, amortecimento e os três cursos por eixo entram em `metadata.physics.suspension` ([resumo de física](../families/ground.car.md#resumo-de-física)).

## Sockets consumidos

- `AxleSocket { id, positionZ, halfTrack, steerable, maxSteerDegrees, tireSet? }` (definido no `wheel-set`, preenchido pela família): fornece a posição do eixo, a bitola (`2 × halfTrack`) e se o eixo esterça. O entre-eixos sai da distância entre os eixos.
- Nenhum socket novo.

## Geometria por LOD e materiais

Sem geometria nesta versão. Sem material, sem peça, sem tag.

## Pivôs

Nenhum novo. O pivô `wheel.<eixo>.<lado>.steer` do `wheel-set` continua com um só `maxSteerDegrees` e passa pelo centro do cubo (sem caster nem KPI). A ficha do `wheel-set` registra o que muda se o esterço externo virar um segundo limite.

## Testes (Fase 2)

Implementados em `tests/physics-suspension.test.ts` (derivação, Ackermann, aviso, fonte única de esterço, isolamento, overrides, comandos e 200 sementes) e `tests/design-and-migration.test.ts` (migração 17 → 18):

- **Assentamento:** `δ = m·g/k` com tolerância de 1 % para três massas e três frequências.
- **Ackermann:** 35° interno com bitola 1,55 m e entre-eixos 2,48 m dá 26,0° externo (tolerância de 0,05°); esterço zero dá zero nos dois lados; eixo não esterçável omite `steer`.
- **Amortecimento:** `c = 2ζ·√(kr·m)` com a mesma taxa da frequência (falha se outra taxa for usada).
- **Curso físico × visual:** o visual nunca passa de `vão + 5 mm`; o físico segue o ponto médio da classe (65 % / 35 %).
- **Folga radial:** ≥ 10 mm (regra N11) em todos os presets; zero erros de geometria/colisor (regra N12).
- **Aviso:** `CAR_SUSPENSION_ARCH_CLASH` dispara quando `car.archClearanceMm` fica abaixo do mínimo do vão de projeto da classe e some quando cabe; nenhum preset dispara.
- **Uma só fonte de esterço máximo:** sockets, `driveBodyOf` e o clipe `drive` seguem os limites do pivô `wheel.<eixo>.<lado>.steer` vindos de `CAR_MAX_STEER_DEGREES` (`35°`).
- **Determinismo e isolamento (skill `vehicle-module-authoring`):** trocar `suspension.*` não altera peças nem sub-seeds de outros módulos; o módulo compõe sem erro numa família que não o conhece.
- **Comando:** `part.select` e `recipe.patch` com sucesso e erro para cada chave; 200 sementes de `recipe.randomize` todas válidas sem tolerância.

## Lacunas registradas

> **Lacuna registrada (12/12/2026) — lacuna 6, continua aberta após pesquisa externa (13/12/2026):** não há fonte primária aberta para a frequência de rodagem nem para o ζ por classe (Milliken e Gillespie não foram encontrados em texto aberto). A consulta externa trouxe apenas literatura técnica especializada secundária (OptimumG *Tech Tips*: passeio 0,5–1,5 Hz com ζ 0,25–0,5; corrida sem downforce 1,5–2,0 Hz com ζ 0,65–0,70), que situa os valores atuais (`1,5 Hz` e `ζ = 0,31`) na metade firme da faixa de rua. Ambos seguem marcados ⚠️ `design-range` sem bloquear o contrato. Dono: fonte primária externa, com aprovação do mantenedor.

> **Lacuna registrada (12/12/2026) — lacuna 11, decidida (mantenedor, 12/12/2026):** o jounce de 60–70 % do curso passa do limite `vão + 5 mm` em quase toda classe. Com valores centrais as quatro classes violam; SUV e picape violam em toda a faixa.
>
> | Classe | Jounce (mm) | Limite `vão + 10 − 5` (mm) |
> | --- | --- | --- |
> | `sport` | 31–71 | 25–35 |
> | `hatch-sedan` | 46–89 | 35–50 |
> | `suv` | 90–126 | 45–65 |
> | `pickup` | 120–175 | 45–65 |
>
> Opções: **(a)** profundidade de caixa de roda derivada; **(b)** limitar o curso **visual** da roda à folga e manter o curso **físico** separado. **Decisão do mantenedor (12/12/2026): (b), implementada na Fase 2.** O contrato carrega os dois cursos: o físico (65 % / 35 % do curso da classe, para a direção e a Fase 4) e o visual (`min(jounce físico, vão + 10 − 5 mm)`). Por decisão local da Fase 2, `CAR_SUSPENSION_ARCH_CLASH` confere se `car.archClearanceMm` atinge o mínimo do vão de projeto da classe (`sport` 20, `hatch-sedan` 30, `suv` 40, `pickup` 40 mm); nenhum preset dispara e o golden de geometria não muda.

> **Decisão (12/12/2026) — altura de rodagem:** a proposta inicial tinha `suspension.rideHeightMillimeters`, mas `ground.car` já tem `car.groundClearanceMeters` (altura do assoalho ao chão, 0,10–0,27 m). Duas chaves para a mesma altura fariam rodas e CG discordarem do que se vê. A chave saiu do schema: a família passa o vão livre como entrada da derivação. Se um dia a suspensão precisar ajustar a altura estática, isso volta como chave nova por revisão desta ficha.

> **Lacuna registrada (12/12/2026):** os ângulos por classe, o vão de projeto, o tipo padrão do eixo traseiro e os pesos do sorteio são ⚠️ sem fonte. Dono: fonte externa, com aprovação do mantenedor.

## Versionamento

O módulo nasceu na versão 1 e entrou na composição de `ground.car` logo depois do `chassis`; o `generatorVersion` da família subiu de 17 para 18. Mudança futura de contrato = bump de versão e de `generatorVersion` das famílias consumidoras.
