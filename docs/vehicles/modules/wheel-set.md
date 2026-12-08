# Módulo `wheel-set` (v6)

**v6 (v0.4, 06/12):** a cúpula e os raios da calota `steel-hubcap` encolhem para sobrar 2 mm de borracha (antes saíam até 9 mm em pneu 135 com `rimDepth` 0), e o degrau do lábio do aro não volta mais em x com a face rente (`GEOM_WINDING_MISMATCH` em 12"/13"). Os presets não mudam.

**v5 (v0.4, 06/12):** pneu fechado e talão assentado no flange do aro (ver "Assentamento do talão" abaixo). A versão subiu porque a geometria mudou em todos os presets e as sub-sementes dependem dela.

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

- **Assentamento do talão (v5).** Pneu e aro leem as mesmas medidas (`rimSeat`): o talão fica em x = ±0,72 × meia-largura do pneu (aro ≈ 0,72 da largura do pneu, como 175/65 R14 em aro 5J) e o topo do flange em r = raio do aro + min(4,5 % do raio, 40 % do flanco). O flanco do pneu nasce exatamente na aresta superior-interna de cada flange, então não há vão de nenhum ângulo (teste: vão axial e radial ≤ 1 mm em 10 estilos × larguras 135–275 + stagger × perfis 30–80 % × aros 12–20" × `rimDepth` 0/1 × LOD 0/1/2). Antes, o pneu terminava em 0,84 × meia-largura e o lábio do aro em 0,56 (vão de 12,5 mm axial e 5,3 mm radial num 175/65 R14).
- Pneu: **sólido fechado**. Torno (`lathe.ts`) de perfil horário no plano (x, r) a partir da aresta do flange: flare do protetor de aro, bojo, ombro, banda. LOD0/1: 6 pontos por lado; LOD2: 3. Mais um **forro interno** (malha à parte, voltada para o eixo, escondida atrás do tambor) entre os dois talões, para não se ver através do pneu. O UV `v` cobre só o flanco/banda visível (a textura de banda 0,28–0,72 e de faixa branca em 0,13/0,87 depende disso); o forro é malha separada para não deslocá-lo. Segmentos em volta: `resolveSegments(48, 8)`. Custo: LOD0/1 igual ao anterior (o forro troca com o segmento extra do aro), LOD2 + 24 triângulos por pneu.
- Aro (face para +X; lado direito espelhado): tambor interno que termina no flange interno (cone até o talão; LOD2: um cone só), lábio externo escalonado partindo do talão, e por estilo: disco estampado; calota com anéis; 5 raios trapezoidais; N raios finos; malha de raios cruzados ±skew. Cubo + tampa central nos estilos raiados. Porcas hexagonais em LOD0.
- `wheels.rimDepth` continua sendo o recuo da face (raios, cubo, prato) atrás do lábio: `rimDepth × 48 mm`. Como o lábio agora fica em 0,72 × meia-largura (era 0,56), a face inteira, o disco e a pinça avançaram ~0,16 × meia-largura em relação ao pneu (a relação entre eles não mudou; o disco fica 20 mm atrás do lábio com `rimDepth` 0). A cúpula da calota (`steel-hubcap`) nunca passa da face externa do flanco do pneu: com `rimDepth` baixo em pneu estreito ela era 28 mm acima da face do aro e saía até 9 mm (135 mm, `rimDepth` 0); agora a altura da cúpula e dos raios da calota encolhe (`rise`) para deixar 2 mm de borracha. Com o padrão 0,35 nada muda.
- **Degrau do lábio do aro.** O perfil do degrau (`stepX`) só anda para dentro: com a face rente (`rimDepth` < ~0,17) o ponto `faceX + 0,004` passava do `lipX − 0,002` anterior e o torno dobrava, o que o inspetor de geometria apontava como `GEOM_WINDING_MISMATCH` em aros de 12" e 13" (já existia antes do assentamento do talão). O ponto agora é `min(faceX + 0,004, lipX − 0,004)`; com o padrão não muda.

## Materiais

Pneu: `rubber-tire`, variante = `treadPattern`. Aro: `chrome`, `aluminum-machined` ou `steel-painted` com `rimColor`. Sub-seeds: `wheel-set:tire`, `wheel-set:rim`.

## Peças, tags e pivôs

- `wheel.<eixo>.<lado>.tire` (tags `wheel`, `tire`) e `.rim` (tags `wheel`, `rim`), origem no centro do cubo.
- Pivô `wheel.<eixo>.<lado>.spin`: rotação, eixo +X, limites ±360 (sem batente).
- Pivô `wheel.<eixo>.<lado>.steer` (só eixos `steerable`): rotação, eixo +Y, limites ±`maxSteerDegrees`. Atalho: passa pelo centro do cubo (sem caster/KPI).

## Testes exigidos

Diâmetro ISO; pneu assentado no flange, fechado, sem aresta aberta, aro fora da borracha, freio livre e orçamento de triângulos de todos os presets × LOD; nenhuma peça do aro passa da face do flanco (largura 135–265 × perfil 30–80 % × aro 12–19" × `rimDepth` 0/1 × LOD 0/2 e todos os estilos no pior caso); zero `GEOM_*` nas rodas (aros 12–20" × `rimDepth` 0/0,1/1 × LOD 0/1/2 × 10 estilos) (`tests/wheels.test.ts`); pneus tocam o chão (`bounds.min.y ≈ 0`); 4 spin + 2 steer no carro; origem das peças = pivô; trocar estilo de aro não altera outros módulos; trocar luzes não altera rodas (`determinism.test.ts`).
