# Módulo `wheel-set` (v4)

**v4 (v0.4, plano 3.1):** offset `wheels.offsetEtMm` (o módulo desloca a roda (35 − ET) mm para fora do plano do cubo; famílias usam `wheelOutboardShift` para validar), pneu traseiro mais largo `wheels.staggerMm` (mesmo diâmetro; `computeWheelDimensions(p, 'rear')`, `AxleSocket.tireSet: 'rear'`), aro `eight-spoke` (Minilite) e disco de freio a 68 % do raio do aro (era 82 %; dossiê B.3), com a pinça na borda do disco. Teste: `tests/wheels.test.ts`.

**v3 (v0.4):** disco de freio em ferro fundido (variante `cast-iron` do material `metal-dark`, porte de GLSL Studies metals/05). Geometria igual à v2.

Código: `src/model/modules/wheel-set.ts` (schema, `AxleSocket`, `computeWheelDimensions`) · `src/generators/modules/wheel-set.ts` (geometria).

## Escopo

Pneu + aro + cubo + porcas em cada lado de cada eixo oferecido. Pivôs de giro e de esterço. Contatos com o chão. Fora do escopo v1: rodado duplo, aro raiado de bicicleta (arame), roda de madeira de carroça, freios/pinças, suspensão.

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
| `wheels.treadPattern` | part | street, all-terrain, slick | street | weighted | Só textura (variante da receita `rubber-tread`). |
| `wheels.rimFinish` | enum | painted, chrome, machined | painted | weighted | |
| `wheels.rimColor` | color | — | #9aa1a8 | weighted | Visível com `painted`. |
| `wheels.boltCount` | int | 3–8 | 4 | uniform | ground.car: 3–6. Porcas só em LOD0. |

## Socket consumido: `AxleSocket`

`{ id, positionZ, halfTrack, steerable, maxSteerDegrees, tireSet? }`. `halfTrack` é o plano do cubo (o módulo soma o deslocamento do ET); `tireSet: 'rear'` monta o pneu do stagger. `halfTrack > 0` → rodas `left` (+X) e `right` (−X); `0` → roda `center` (moto, bicicleta). A altura do cubo é sempre o raio do pneu (roda apoiada em y = 0).

## Derivados

`computeWheelDimensions(parameters, tireSet = 'front') → { rimRadius, tireRadius, tireWidth, sidewallHeight }` em metros; `wheelOutboardShift(parameters)` = deslocamento do ET em metros. Famílias **devem** usar isso para dimensionar caixas de roda e validar folgas.

## Geometria

- Pneu: torno (`lathe.ts`) de perfil horário no plano (x, r): flanco com bojo, ombro, banda. LOD0/1: 12 pontos; LOD2: 6. Segmentos em volta: `resolveSegments(48, 8)`.
- Aro (face para +X; lado direito espelhado): tambor interno, lábio, e por estilo: disco estampado; calota com anéis; 5 raios trapezoidais; N raios finos; malha de raios cruzados ±skew. Cubo + tampa central nos estilos raiados. Porcas hexagonais em LOD0.

## Materiais

Pneu: `rubber-tire`, variante = `treadPattern`. Aro: `chrome`, `aluminum-machined` ou `steel-painted` com `rimColor`. Sub-seeds: `wheel-set:tire`, `wheel-set:rim`.

## Peças, tags e pivôs

- `wheel.<eixo>.<lado>.tire` (tags `wheel`, `tire`) e `.rim` (tags `wheel`, `rim`), origem no centro do cubo.
- Pivô `wheel.<eixo>.<lado>.spin`: rotação, eixo +X, limites ±360 (sem batente).
- Pivô `wheel.<eixo>.<lado>.steer` (só eixos `steerable`): rotação, eixo +Y, limites ±`maxSteerDegrees`. Atalho: passa pelo centro do cubo (sem caster/KPI).

## Testes exigidos

Diâmetro ISO; pneus tocam o chão (`bounds.min.y ≈ 0`); 4 spin + 2 steer no carro; origem das peças = pivô; trocar estilo de aro não altera outros módulos; trocar luzes não altera rodas (`determinism.test.ts`).
