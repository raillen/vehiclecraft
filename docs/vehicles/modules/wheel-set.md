# Módulo `wheel-set` (v8)

**v8 (16/12/2026, ADR-35):** só geometria do aro, sem parâmetro novo e com o encaixe intacto. Nos cinco estilos de raios com janelas (`five-spoke`, `split-spoke`, `deep-dish`, `eight-spoke`, `multi-spoke`), o LOD0 troca os raios soltos por **uma face fundida** feita com Manifold: os raios, um disco de cubo (0,30 do raio) e um anel externo (0,06 do raio de largura) são somados em 2D, os cantos côncavos ganham filete de 0,05 do raio (`offset` positivo e depois negativo) e o contorno é extrudado na profundidade dos raios (26 mm). As janelas entre os raios saem recortadas e arredondadas, como num aro fundido. O alargamento de 35 % perto do aro (o `flare` da v7) saiu, porque o anel e os filetes já fazem a junção. LOD1 e LOD2 seguem com raios soltos (orçamento). Custo do aro em 17" (LOD0 → LOD1): five-spoke 2350 → 604, split-spoke 2828 → 604, deep-dish 2544 → 660, eight-spoke 2396 → 584, multi-spoke 2512 → 584 triângulos. Pior preset: LOD0 64 285, LOD1 19 013, LOD2 9 640 (dentro do orçamento). Os outros cinco estilos não mudam. Teste: `tests/solid.test.ts` (sem erro, LOD0 > 3× o LOD1, determinismo).

**v7 (v0.4, 11/12):** só geometria de aro e pneu; sem parâmetro novo e com o encaixe (raio externo, largura, offset, pivôs de giro e esterço) intacto. Os raios nascem do cubo e entram no tambor (antes terminavam a 0,82–0,91 do raio e o tambor ficava a 0,97, então soltavam do aro); as porcas formam um círculo centrado no cubo, sentadas no fundo da cavidade, com tampa central; o lábio do aro é fino e escalonado (antes a face plana de 0,06 do raio lia como um anel branco grosso); o tambor ganha profundidade (0,94 do raio); o pneu ganha perfil real (banda plana com 4 sulcos no padrão `street` em LOD0, ombro arredondado, flanco abaulado, talão assentado no aro). Os 10 estilos continuam distintos. Custo (pior caso, 5 presets): LOD0 40 445 → 52 573, LOD1 19 046 → 18 954, LOD2 9 605 → 9 377 triângulos; o detalhe novo é só LOD0.

**v6 (v0.4, 06/12):** a cúpula e os raios da calota `steel-hubcap` encolhem para sobrar 2 mm de borracha (antes saíam até 9 mm em pneu 135 com `rimDepth` 0), e o degrau do lábio do aro não volta mais em x com a face rente (`GEOM_WINDING_MISMATCH` em 12"/13"). Os presets não mudam.

**v5 (v0.4, 06/12):** pneu fechado e talão assentado no flange do aro (ver "Assentamento do talão" abaixo). A versão subiu porque a geometria mudou em todos os presets e as sub-sementes dependem dela.

**v4 (v0.4, plano 3.1):** offset `wheels.offsetEtMm` (o módulo desloca a roda (35 − ET) mm para fora do plano do cubo; famílias usam `wheelOutboardShift` para validar), pneu traseiro mais largo `wheels.staggerMm` (mesmo diâmetro; `computeWheelDimensions(p, 'rear')`, `AxleSocket.tireSet: 'rear'`), aro `eight-spoke` (Minilite) e disco de freio a 68 % do raio do aro (era 82 %; dossiê B.3), com a pinça na borda do disco. Teste: `tests/wheels.test.ts`.

**v3 (v0.4):** disco de freio em ferro fundido (variante `cast-iron` do material `metal-dark`, porte de GLSL Studies metals/05). Geometria igual à v2.

Código: `src/model/modules/wheel-set.ts` (schema, `AxleSocket`, `computeWheelDimensions`) · `src/generators/modules/wheel-set.ts` (geometria).

## Escopo

Pneu + aro + cubo + porcas em cada lado de cada eixo oferecido. Pivôs de giro e de esterço. Contatos com o chão. Fora do escopo v1: rodado duplo, aro raiado de bicicleta (arame), roda de madeira de carroça, freios/pinças, suspensão.

> **Lacuna 3 parcialmente fechada (Fase 4a, 13/12/2026):** o pivô `steer` continua sem caster/KPI/camber (o esterço externo de Ackermann passou a ser derivado na [suspensão](suspension.md#esterço-ackermann) e a fonte única de esterço máximo está unificada na Fase 2, enquanto `maxSteerDegrees` do `AxleSocket` vale como esterço interno mantendo um só limite no pivô). Para o atrito (μ) e a resistência ao rolamento (Crr) por `wheels.treadPattern`, as fontes primárias fecharam na Fase 4a `street` (μ `0,90` `dossie` em Han et al. 2022; Crr `0,0085` `dossie` no Regulamento UE 2020/740) e `slick` (μ `1,50` `dossie` em Pacejka 2006). `all-terrain`, `semi-slick` e os Crr de `all-terrain`/`semi-slick`/`slick` seguem em `design-range` (só fontes secundárias ou sem fonte; ver [fontes](../../research/fisica-veicular.md#fontes) e seção "Extensão (ADR-21)" abaixo).

## Mudanças da v2 (ADR-09, ADR-11)

- Peças por roda: pneu, aro, **disco de freio e pinça** (`wheel.<eixo>.<lado>.{tire,rim,disc,caliper}`).
- Novas chaves: `wheels.rimDepth` (profundidade do aro), `wheels.caliperColor`, `wheels.whitewall` (faixa branca).
- Pivôs aninhados: `…steer` (pai, eixo vertical) → `…spin` (filho, eixo do eixo). Clipes `wheels_spin` e `steer_sweep` (ADR-09).

## Referências

- Código métrico ISO de pneu (ex.: 175/65 R14): largura de seção em mm / perfil em % da largura / aro em polegadas. Diâmetro externo = `2 × largura × perfil/100 + aro × 25,4` mm. 175/65 R14 = **583,1 mm**; 205/55 R16 = 632 mm. Fonte: [Tire code — Wikipedia](https://en.wikipedia.org/wiki/Tire_code) (resume a norma ISO e a equivalência ETRTO/TRA/JATMA). Verificado em teste (`schema-and-validation.test.ts`).
- Faixas de aro de carros de passeio: 12"–20" comuns; o módulo aceita 10"–24" para servir de motos a caminhões leves (hipótese: confirmar ao abrir cada família).

## Schema (`wheels.*`)

| Chave | Tipo | Limites módulo | Default | Random | Notas |
| --- | --- | --- | --- | --- | --- |
| `wheels.rimStyle` | part | steel-plain, steel-hubcap, five-spoke, split-spoke, deep-dish, eight-spoke, multi-spoke, mesh, aero-turbofan, wire-classic | steel-hubcap | weighted | Cards com vista `wheel`, tags `wheel`. |
| `wheels.spokeCount` | int | 6–12 | 8 | uniform | Visível só para multi-spoke e mesh. |
| `wheels.rimDiameterInches` | int | 10–24 | 14 | triangular | ground.car estreita para 12–20. |
| `wheels.tireWidthMm` | int | 25–395 (passo 5) | 175 | triangular | ground.car: 135–265. |
| `wheels.tireAspectPercent` | int | 25–100 (passo 5) | 65 | triangular | ground.car: 30–80. |
| `wheels.offsetEtMm` | int | −20–45 mm | 35 | triangular | ground.car sorteia 28–45. |
| `wheels.staggerMm` | int | 0–60 mm (passo 5) | 0 | fixed | Pneu traseiro mais largo, mesmo diâmetro. |
| `wheels.treadPattern` | part | street, semi-slick, all-terrain, slick | street | weighted (`slick` 0,3) | Define a variante da receita `rubber-tread`, os sulcos da banda do `street` no LOD0 e, desde a Fase 3, μ e Crr do pneu. |
| `wheels.rimFinish` | enum | painted, chrome, machined | painted | weighted | |
| `wheels.rimColor` | color | — | #9aa1a8 | weighted | Visível com `painted`. |
| `wheels.boltCount` | int | 3–8 | 4 | uniform | ground.car: 3–6. Porcas só em LOD0. |

## Socket consumido: `AxleSocket`

`{ id, positionZ, halfTrack, steerable, maxSteerDegrees, tireSet? }`. `halfTrack` é o plano do cubo (o módulo soma o deslocamento do ET); `maxSteerDegrees` é o esterço **interno** máximo (mantém o nome do campo; o esterço externo de Ackermann é derivado em `physics/suspension.ts`); `tireSet: 'rear'` monta o pneu do stagger. `halfTrack > 0` → rodas `left` (+X) e `right` (−X); `0` → roda `center` (moto, bicicleta). A altura do cubo é sempre o raio do pneu (roda apoiada em y = 0).

## Derivados

`computeWheelDimensions(parameters, tireSet = 'front') → { rimRadius, tireRadius, tireWidth, sidewallHeight }` em metros; `wheelOutboardShift(parameters)` = deslocamento do ET em metros. Famílias **devem** usar isso para dimensionar caixas de roda e validar folgas.

## Extensão (ADR-21)

Estado: **implementada na Fase 3 (13/12/2026) e recalibrada com fontes na Fase 4a (13/12/2026)**, sem chave nova e sem bump de `WHEEL_SET_MODULE_VERSION` (a lista de valores de `treadPattern` e a geometria não mudaram; o módulo só ganhou o tipo e a leitura `readTreadPattern`). Decisão: [ADR-21](../../decisoes/adr-21-fisica-por-carro.md). Plano: [PHYSICS_PLAN](../../PHYSICS_PLAN.md). Código: `src/model/physics/tire.ts` (`TIRE_TREAD_SPECS`, `deriveTire`).

**Resposta curta:** o módulo **não ganha chave nova**. O pneu entrega ao modelo físico o raio e dois coeficientes, e os coeficientes saem de `wheels.treadPattern`, que já existe com quatro valores.

- **Raio.** `tire.radiusMeters` é `computeWheelDimensions(parameters, tireSet).tireRadius`, a mesma conta que gera a malha (regra do dossiê: colisor e roda saem dos mesmos números da malha). Exemplo conferido em teste: 205/55 R16 → `203,2 + 112,75 = 315,95 mm ≈ 0,316 m` (tolerância de 0,5 mm), e o traseiro em stagger mantém o diâmetro do dianteiro. Procedência: `derived`.
- **Atrito e rolamento.** `tire.frictionCoefficient` (μ) e `tire.rollingResistanceCoefficient` (Crr) vêm de uma **tabela de dados** indexada por `treadPattern`. Valor novo de `treadPattern` = linha nova na tabela, sem editar lógica (o teste falha se faltar a linha). Na Fase 4a (13/12/2026), os valores da Fase 3 foram recalibrados contra fontes primárias ([fontes](../../research/fisica-veicular.md#fontes)): `street` (μ e Crr) e `slick` (μ) viram `dossie`; os demais ficam em `design-range` (conferência secundária ou sem fonte primária aberta), preservando a ordem `all-terrain < street < semi-slick < slick`.

| `treadPattern` | μ (procedência) | Crr (procedência) | Fonte / justificativa |
| --- | --- | --- | --- |
| `all-terrain` | 0,85 (`design-range`) | 0,0095 (`design-range`) | secundária: teste promobil / Tyre Reviews (AT em asfalto próximo ao de rua, Crr 0,0078–0,0107); fica abaixo de `street` |
| `street` | 0,90 (`dossie`) | 0,0085 (`dossie`) | primárias: Han et al. 2022 (asfalto seco [0,80; 0,92]) e Regulamento (UE) 2020/740 (C1 classes A–D 0,0065–0,0105) |
| `semi-slick` | 1,05 (`design-range`) | 0,0090 (`design-range`) | secundária para μ: Tire Rack UHP all-season efetivo 0,99–1,08 (semi-slick dedicado não encontrado); Crr sem fonte |
| `slick` | 1,50 (`dossie`) | 0,0080 (`design-range`) | primária para μ: Pacejka 2006 (*"racing tyres may reach 1.5 to 2"*, borda inferior); Crr sem fonte |

- A ordem de μ segue o [dossiê de física, §4.2](../../research/fisica-veicular.md) e a recomendação do relatório externo: em asfalto, `all-terrain` é levemente inferior ao pneu de rua e `semi-slick` / `slick` sobem acima. O `frictionSlip` de 1,4 a 2,8 de outro motor (cannon-es) **não é μ** e não entra aqui.
- **Efeito medido no dinamômetro** (carro padrão na Fase 4a, `standard`/`medium`, `Cd = 0,32`, `CdA = 0,66 m²`, 0–100 km/h; [tabelas do powertrain](powertrain.md#tabelas-e-dinamômetro-v6)): `all-terrain` 7,37 s, `street` 7,20 s, `semi-slick` 6,85 s, `slick` 6,25 s. Entre os extremos são 1,12 s: com μ de rua em 0,90 e tração dianteira o limite `μ · N_motriz` pesa ainda mais no 0–100 do carro padrão. **Com a massa girante ([ADR-31](../../decisoes/adr-31-massa-girante.md), 15/12/2026):** `all-terrain` 8,26 s, `street` 8,12 s, `semi-slick` 8,06 s, `slick` 8,03 s. O carro padrão passa a ser limitado pela potência, então o pneu quase não muda o 0–100.
- **`wheels.compound` foi descartado** (12/12/2026): `treadPattern` já separa rua, semi-slick, uso misto e slick; uma segunda chave de composto duplicaria a escolha e abriria combinações incoerentes (slick com borracha de neve).
- **Esterço (implementado na Fase 2).** O esterço externo (Ackermann a 100 %) é derivado em `src/model/physics/suspension.ts` ([suspensão](suspension.md#esterço-ackermann)). O pivô `steer` segue com um só `maxSteerDegrees` (que vale como o esterço **interno**, mantendo o nome do campo e sem bump de `WHEEL_SET_MODULE_VERSION`) e passando pelo centro do cubo; `drive-physics.ts` e `animation.ts`/`drive-motion.ts` leem os limites desse pivô em vez de manter constantes próprias. Se uma fase futura animar o esterço externo distinto no GLB, aí o contrato do pivô ganha um segundo limite e há bump do módulo e do `generatorVersion`.
- **Versão e geometria.** Sem bump do módulo. Mas **trocar `treadPattern` muda a malha do pneu**, e não só a textura e os coeficientes: a banda do `street` tem 4 sulcos no LOD0 e as outras três não têm esses sulcos. Por isso o teste de isolamento compara tudo **menos** as peças `wheel.*.tire`, que podem (e devem) mudar; nenhuma outra peça nem sub-seed muda. A frase anterior desta ficha ("trocar `treadPattern` não muda a geometria") estava errada para o pneu e foi corrigida.

### Testes exigidos (Fase 3)

**Feitos** em `tests/physics-powertrain.test.ts`:

- todo valor de `treadPattern` tem linha na tabela de μ e Crr (o teste falha se alguém acrescentar um valor sem linha);
- μ cresce de `all-terrain` para `street`, `semi-slick` e `slick`; Crr é positivo em todas as linhas;
- procedência `dossie` para μ e Crr de `street` (dentro de `[0,80; 0,92]` e `[0,0065; 0,0105]`) e para μ de `slick`, e `design-range` nos demais;
- `deriveTire` recusa raio não positivo (`RangeError`);
- `tire.radiusMeters` = `tireRadius` de `computeWheelDimensions` para o 205/55 R16 (0,316 m, tolerância de 0,5 mm) e para o stagger traseiro;
- a receita lida de verdade: trocar `wheels.treadPattern` na receita muda o μ derivado;
- trocar `treadPattern` muda só as malhas `wheel.*.tire` (e o material do pneu): toda outra peça e toda sub-seed de textura ficam iguais.

## Geometria

- **Assentamento do talão (v5).** Pneu e aro leem as mesmas medidas (`rimSeat`): o talão fica em x = ±0,72 × meia-largura do pneu (aro ≈ 0,72 da largura do pneu, como 175/65 R14 em aro 5J) e o topo do flange em r = raio do aro + min(4,5 % do raio, 40 % do flanco), com o lábio do flange de 12 mm em x (constantes `BEAD_X_RATIO` e `FLANGE_THICKNESS` em `wheel-set.ts`). O flanco do pneu nasce exatamente na aresta superior-interna de cada flange, então não há vão de nenhum ângulo (teste: vão axial e radial ≤ 1 mm em 10 estilos × larguras 135–275 + stagger × perfis 30–80 % × aros 12–20" × `rimDepth` 0/1 × LOD 0/1/2). Antes, o pneu terminava em 0,84 × meia-largura e o lábio do aro em 0,56 (vão de 12,5 mm axial e 5,3 mm radial num 175/65 R14).
- Pneu: **sólido fechado**. Torno (`lathe.ts`) de perfil horário no plano (x, r) a partir da aresta do flange: flare do protetor de aro, bojo do flanco, ombro arredondado, banda plana. LOD0: 7 pontos por lado, mais 4 sulcos trapezoidais (0,45 cm de fundo no máximo) na banda quando `treadPattern` é `street`; LOD1: 6; LOD2: 3. Mais um **forro interno** (malha à parte, voltada para o eixo, escondida atrás do tambor) entre os dois talões, para não se ver através do pneu. O UV `v` cobre só o flanco/banda visível (a textura de banda 0,28–0,72 e de faixa branca em 0,13/0,87 depende disso); o forro é malha separada para não deslocá-lo. Segmentos em volta: `resolveSegments(48, 8)`. Custo na v5: LOD0/1 igual ao da v4 (o forro troca com o segmento extra do aro), LOD2 + 24 triângulos por pneu; o perfil e os sulcos da v7 sobem só o LOD0 (números no topo desta ficha).
- Aro (face para +X; lado direito espelhado): tambor interno a 0,94 do raio que termina no flange interno (cone até o talão; LOD2: um cone só), lábio externo **fino e escalonado** (borda arredondada de ~8,5 mm sobre o talão, descendo em degrau até o tambor), e por estilo: disco estampado; calota com anéis; 5 raios trapezoidais; N raios finos; malha de raios cruzados ±skew. **Os raios crescem do cubo e terminam em 0,96 do raio, dentro do tambor** (0,86 no `deep-dish`, cuja face é rebaixada; as aletas do `aero-turbofan` e as nervuras do `steel-plain` ficam sobre o prato). Em LOD0 (v8) os cinco estilos com janelas são uma face fundida única (raios + disco do cubo + anel externo, janelas com filete); em LOD1/2 são raios soltos. Cubo (LOD0): colar que engole a raiz dos raios + tigela com tampa central elevada; nos estilos `steel-*` o prato faz esse papel e o `steel-plain` ganha tampa própria. Porcas hexagonais em LOD0: `wheels.boltCount` delas num círculo de 0,18 do raio, centradas no cubo (a fase meio passo desloca a primeira para fora do eixo), com a base 1–2 mm abaixo do fundo da tigela (ou do prato, no `steel-plain`); a calota `steel-hubcap` não tem porcas.
- `wheels.rimDepth` continua sendo o recuo da face (raios, cubo, prato) atrás do lábio: `rimDepth × 48 mm`. Como o lábio agora fica em 0,72 × meia-largura (era 0,56), a face inteira, o disco e a pinça avançaram ~0,16 × meia-largura em relação ao pneu (a relação entre eles não mudou; o disco fica 20 mm atrás do lábio com `rimDepth` 0). A cúpula da calota (`steel-hubcap`) nunca passa da face externa do flanco do pneu: com `rimDepth` baixo em pneu estreito ela era 28 mm acima da face do aro e saía até 9 mm (135 mm, `rimDepth` 0); agora a altura da cúpula e dos raios da calota encolhe (`rise`) para deixar 2 mm de borracha. Com o padrão 0,35 nada muda.
- **Degrau do lábio do aro.** O perfil do degrau (`stepX`) só anda para dentro: com a face rente (`rimDepth` < ~0,17) o ponto `faceX + 0,004` passava do `lipX − 0,002` anterior e o torno dobrava, o que o inspetor de geometria apontava como `GEOM_WINDING_MISMATCH` em aros de 12" e 13" (já existia antes do assentamento do talão). O ponto agora é `min(faceX + 0,004, lipX − 0,004)`; com o padrão não muda. Pelo mesmo motivo (suavização inverte normais em curva fechada) o flange interno é um torno à parte do tambor, e o cubo LOD0 são dois tornos.

## Materiais

Pneu: `rubber-tire`, variante = `treadPattern`. Aro: `chrome`, `aluminum-machined` ou `steel-painted` com `rimColor`. Sub-seeds: `wheel-set:tire`, `wheel-set:rim`.

## Peças, tags e pivôs

- `wheel.<eixo>.<lado>.tire` (tags `wheel`, `tire`) e `.rim` (tags `wheel`, `rim`), origem no centro do cubo.
- Pivô `wheel.<eixo>.<lado>.spin`: rotação, eixo +X, limites ±360 (sem batente).
- Pivô `wheel.<eixo>.<lado>.steer` (só eixos `steerable`): rotação, eixo +Y, limites ±`maxSteerDegrees`. Atalho: passa pelo centro do cubo (sem caster/KPI).

## Testes exigidos

Diâmetro ISO; pneu assentado no flange, fechado, sem aresta aberta, aro fora da borracha, freio livre e orçamento de triângulos de todos os presets × LOD; nenhuma peça do aro passa da face do flanco (largura 135–265 × perfil 30–80 % × aro 12–19" × `rimDepth` 0/1 × LOD 0/2 e todos os estilos no pior caso); zero `GEOM_*` nas rodas (aros 12–20" × `rimDepth` 0/0,1/1 × LOD 0/1/2 × 10 estilos) (`tests/wheels.test.ts`); pneus tocam o chão (`bounds.min.y ≈ 0`); 4 spin + 2 steer no carro; origem das peças = pivô; trocar estilo de aro não altera outros módulos; trocar luzes não altera rodas (`determinism.test.ts`).
