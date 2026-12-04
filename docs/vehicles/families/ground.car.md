# Ficha de família — `ground.car`

- **Prioridade:** P0 (fatia vertical)
- **Estado:** implementada — `generatorVersion` 2: hatch, sedã/cupê, perua, SUV e picape; 2 a 5 portas; painéis móveis, interior e canais de luz animáveis
- **Módulos compostos:** [wheel-set](../modules/wheel-set.md) v2, [lights](../modules/lights.md) v2, [glazing](../modules/glazing.md) v2, [powertrain](../modules/powertrain.md) v2, [seating](../modules/seating.md) v1
- **Código:** `src/model/families/ground/car/{index,schema,layout,archetypes}.ts`, `src/generators/ground/car/{sections,body,details,interior,generate}.ts`
- **Decisões:** [ADR-08](../../decisoes/adr-08-carroceria-loft.md), [ADR-09](../../decisoes/adr-09-animacao-pivos-luzes.md), [ADR-10](../../decisoes/adr-10-aleatoriedade-coerente.md), [ADR-11](../../decisoes/adr-11-estilos-portas-paineis.md); pesquisa em [vehicle-references](../../research/vehicle-references.md), [hatches](../../research/hatchback-archetypes.md) e [demais carrocerias](../../research/families/ground.car-bodies.md)

## 1. Escopo

Carro de passeio em cinco carrocerias (`car.bodyStyle`): hatch (3/5 portas), sedã (2/4 — o cupê é o sedã de 2 portas), perua e SUV (3/5) e picape (cabine simples 2 / dupla 4, com caçamba). Quatro épocas de desenho (`car.era`) guiam o sorteio coerente. Exterior completo, interior básico (painel, volante, bancos, forro) visível pelos vidros e portas abertas, e partes animáveis: portas, capô, porta-malas/tampa/caçamba, teto solar, esterço e giro das rodas, luzes por função.

Fora do escopo do v2: suspensão, limpadores, conversível, recortes não convexos nas janelas laterais fixas (ver §9).

## 2. Referências reais

| Modelo | Comprimento | Largura | Altura | Entre-eixos | Fonte |
| --- | --- | --- | --- | --- | --- |
| Fiat Uno (1ª geração, 1983) | 3645–3689 mm | 1549–1562 mm | 1405–1422 mm | 2362 mm | [Wikipedia: Fiat Uno](https://en.wikipedia.org/wiki/Fiat_Uno) |
| Renault Kwid | 3679–3740 mm | 1579 mm | 1478 mm | 2422 mm; vão livre 180 mm | [Wikipedia: Renault Kwid](https://en.wikipedia.org/wiki/Renault_Kwid) |
| Volkswagen Golf Mk7 (hatch) | 4255–4280 mm | 1791–1799 mm | 1435–1514 mm | 2619–2637 mm | [Wikipedia: Golf Mk7](https://en.wikipedia.org/wiki/Volkswagen_Golf_Mk7) |

Consequências para os limites: comprimento 3,30–4,50 m, largura 1,50–1,85 m, altura 1,35–1,70 m, entre-eixos 2,20–2,75 m, vão livre 0,10–0,25 m. Defaults (3,70 × 1,62 × 1,45 m, entre-eixos 2,40 m) ficam entre Uno e Kwid. Pneus pelo código ISO (ver [wheel-set](../modules/wheel-set.md)). Placa Mercosul 400 × 130 mm (Resolução CONTRAN 780/2019 — **a verificar** no texto oficial). Altura de faróis: ver nota de hipótese em [lights](../modules/lights.md).

## 3. Anatomia em partes

| Grupo | `partId` (exemplos) | Dono | Motor |
| --- | --- | --- | --- |
| Carroceria fixa | `body.lower`, `body.greenhouse`, `body.front-face`, `body.rear-face`, `body.bumpers` | ground.car | loft de estações com furos onde há painel móvel ou vidro (ADR-08, ADR-11); para-choques por varredura em planta |
| Painéis móveis | `door.<linha>.<lado>.skin[-1]`, `hood.skin`, `hatch.skin`, `trunk.skin`, `tailgate.skin` | ground.car | o mesmo loft recortado por faixa de índice, com fresta de 5 mm e casca interna |
| Detalhes | grade, placas, retrovisores, maçanetas, molduras, forros de caixa de roda, rack, aerofólio, teto solar | ground.car | painéis, varredura, torno |
| Interior | `interior.dash`, `interior.headliner`, volante, assoalho | ground.car | painéis + casca interna |
| Bancos | `seating.*` | seating | painéis arredondados |
| Rodas | `wheel.<eixo>.<lado>.{tire,rim,disc,caliper}` | wheel-set | torno + painéis |
| Luzes | `lights.<função>.<lado>.{bezel,emitter,lens}` | lights | painéis; emissores com origem no próprio centro |
| Vidros | `glazing.<grupo>.{glass,frame,backing}` | glazing | contorno convexo; vidro de painel móvel vai no grupo do painel |
| Motorização | escapamento, tomada de recarga, bocal de combustível, cofre | powertrain | torno / painéis |

## 4. Parâmetros

### 4.1 Próprios (`car.*`)

¹ Disponibilidade depende de outros campos (ADR-11): 2/4 portas só sem tampa traseira (sedã, picape); 3/5 só com tampa (hatch, perua, SUV); `kammback` só em hatch e SUV. Card indisponível aparece desabilitado com a explicação; comandos de edição aplicam `normalizeCarParameters` (2↔3, 4↔5, kammback→upright) antes de validar.

| Chave | Rótulo | Tipo | Valores |
| --- | --- | --- | --- |
| `car.bodyStyle` | Carroceria | part | `hatch`, `sedan`, `wagon`, `suv`, `pickup` |
| `car.era` | Época de design | part | `eighties`, `nineties`, `two-thousands`, `modern` |
| `car.doorCount` | Portas | part | `2`¹, `3`¹, `4`¹, `5`¹ |
| `car.lengthMeters` | Comprimento | float | 3,3–5,2 m |
| `car.widthMeters` | Largura | float | 1,5–1,92 m |
| `car.heightMeters` | Altura | float | 1,32–1,85 m |
| `car.wheelbaseMeters` | Entre-eixos | float | 2,2–3,2 m |
| `car.frontOverhangRatio` | Balanço dianteiro | float | 0,4–0,65 fração |
| `car.groundClearanceMeters` | Vão livre | float | 0,1–0,27 m |
| `car.dashToAxleMeters` | Painel ao eixo (dash-to-axle) | float | 0–0,5 m |
| `car.beltLineRatio` | Linha de cintura | float | 0,52–0,72 fração |
| `car.windshieldRakeDegrees` | Inclinação do para-brisa | float | 40–68 ° |
| `car.tumblehomeRatio` | Afinamento da cabine | float | 0–0,25 fração |
| `car.rearShape` | Traseira | part | `upright`, `sloped`, `kammback`¹ |
| `car.deckLengthMeters` | Tampa do porta-malas | float | 0,3–0,95 m |
| `car.noseShape` | Frente | part | `rounded`, `wedge`, `boxy` |
| `car.characterLine` | Linha de caráter | part | `smooth`, `crease` |
| `car.grilleStyle` | Grade | part | `slot`, `mesh`, `closed`, `bar` |
| `car.bumperStyle` | Para-choques | part | `body-color`, `black-plastic`, `chrome` |
| `car.cladding` | Proteções laterais | part | `none`, `rocker`, `full` |
| `car.spoiler` | Aerofólio | part | `none`, `roof-lip`, `wing` |
| `car.sunroof` | Teto solar | part | `none`, `sliding`, `panoramic` |
| `car.archFlareMeters` | Alargador de para-lama | float | 0–0,05 m |
| `car.twoToneRoof` | Teto em dois tons | bool | sim/não |
| `car.roofRails` | Rack de teto | bool | sim/não |
| `car.mirrors` | Retrovisores | bool | sim/não |
| `car.mirrorStyle` | Retrovisor | part | `classic`, `aero` |
| `car.handleStyle` | Maçanetas | part | `pull`, `flush` |
| `car.licensePlates` | Placas | bool | sim/não |

### 4.2 Herdados

- Base universal: 12 chaves `base.*`, incluindo **acabamento da pintura** (brilhante, metálica, perolizada, acetinada, fosca, cromo, camaleão) e **envelopamento** (liso, faixas, faixa lateral, duas cores, degradê, fibra de carbono, camuflado) — [Fundação §1](../FOUNDATION.md), [materiais](../../materials/README.md).
- `wheel-set` v2 (aro, raios, ISO do pneu, banda, acabamento, profundidade do aro, cor da pinça, faixa branca), `lights` v2 (formatos, DRL, neblina), `glazing` v2, `powertrain` v2, `seating` v1.

Total: 68 parâmetros (30 próprios + 38 herdados), medidos por `family.describe`.

### 4.3 Sorteio coerente (ADR-10)

`car.bodyStyle` e `car.era` são sorteados primeiro; comprimento, entre-eixos (fração do comprimento), altura, largura, vão livre e balanço vêm do envelope da carroceria; inclinação do para-brisa, cintura, afinamento e aro vêm do envelope da época; pesos de grade, para-choque, frente e retrovisor também dependem da época. Tabelas em `src/model/families/ground/car/archetypes.ts`.

### 4.4 Layout dimensional

`computeCarLayout` (`src/model/families/ground/car/layout.ts`) converte as medidas em cotas: eixos a ±entre-eixos/2, nariz e cauda pelos balanços, cintura pela fração da altura, base do para-brisa (`zCowl`) recuada do eixo dianteiro pelo dash-to-axle, teto pelas linhas do para-brisa e da traseira, vãos de porta (`doors`), abertura traseira (`rearOpening`: hatch, trunk ou tailgate), caçamba (`bed`) e arredondamentos de frente, queixo e traseira. As seções transversais ficam em `src/generators/ground/car/sections.ts`. O código é a fonte das fórmulas; esta ficha não as repete para não envelhecer.

### 4.5 Regras semânticas

| Código | Condição (resumo) |
| --- | --- |
| `CAR_WHEEL_TOO_TALL` | topo da caixa de roda acima da cintura/capô menos 0,12 m |
| `CAR_OVERHANG_TOO_SHORT` | balanço menor que o raio da caixa + folga |
| `CAR_TIRES_TOO_WIDE` | assoalho entre caixas < 0,90 m |
| `CAR_CABIN_TOO_SHORT` | teto curto demais para a cabine |
| `CAR_FLOOR_ABOVE_WHEELS` | vão livre ≥ 1,6 × raio do pneu |
| `CAR_DOORS_PAST_CABIN` | portas passam do fim da cabine |
| `CAR_REAR_DOOR_TOO_SHORT` | porta traseira estreita demais entre a coluna B e a caixa de roda |
| `CAR_BED_TOO_SHORT` | picape sem comprimento para caçamba atrás da cabine |
| `CAR_ELECTRIC_OPEN_GRILLE` (info) | elétrico com grade aberta |

## 5. Presets

Medido em 03/12/2026 (`family.generate`, Node):

| Preset | Estilo | Carroceria | Portas | LOD0 / LOD1 / LOD2 (tris) |
| --- | --- | --- | --- | --- |
| Popular clássico (`car.popular-classico`) | realistic-pbr | hatch | 3 | 19645 / 10437 / 5359 |
| Compacto moderno (`car.compacto-moderno`) | realistic-pbr | hatch | 5 | 20107 / 10605 / 5745 |
| Hot hatch (`car.hot-hatch`) | realistic-pbr | hatch | 3 | 21099 / 11271 / 6075 |
| Elétrico urbano (`car.eletrico-urbano`) | stylized-hq | hatch | 5 | 17017 / 9321 / 5531 |
| Aventureiro rural (`car.aventureiro`) | realistic-pbr | hatch | 5 | 22169 / 11783 / 6301 |
| Sedã familiar (`car.sedan-familiar`) | realistic-pbr | sedan | 4 | 20238 / 10706 / 5830 |
| Cupê clássico (`car.cupe-classico`) | realistic-pbr | sedan | 2 | 20500 / 10740 / 5460 |
| Perua (`car.perua`) | realistic-pbr | wagon | 5 | 20723 / 11033 / 5931 |
| SUV urbano (`car.suv-urbano`) | realistic-pbr | suv | 5 | 21365 / 11523 / 6375 |
| Picape cabine dupla (`car.picape-cabine-dupla`) | realistic-pbr | pickup | 4 | 21444 / 11228 / 6058 |
| Picape de trabalho (`car.picape-trabalho`) | realistic-pbr | pickup | 2 | 19796 / 10230 / 5208 |
| Esportivo envelopado (`car.envelopado`) | realistic-pbr | hatch | 3 | 21049 / 11445 / 6393 |
| Hatch retrô PS1 (`car.retro-ps1`) | retro-ps1 | hatch | 3 | 7671 / 5569 / 4705 |
| Popular abandonado (`car.abandonado`) | realistic-pbr | hatch | 3 | 19745 / 10121 / 5137 |

## 6. Pivôs, canais de luz e sockets

Carro padrão (hatch 5 portas):

| Pivô | Papel | Limites |
| --- | --- | --- |
| `door.{front,rear}.{left,right}` | `door-hinge` | 0–68° |
| `hood` | `hood-hinge` | 0–58° |
| `hatch` / `trunk` / `tailgate` | conforme a carroceria | 0–85° (hatch) |
| `sunroof` | `sunroof-slide` (translação) | só com `car.sunroof = sliding` |
| `wheel.front.{left,right}.steer` → `.spin` | `wheel-steer` (pai) → `wheel-spin` | ±35° / giro contínuo |
| `wheel.rear.{left,right}.spin` | `wheel-spin` | giro contínuo |

Canais de luz: `low-beam`, `high-beam`, `tail`, `brake`, `reverse`, `indicator-left`, `indicator-right` e, com neblina, `fog`. Clipes padrão: `doors_open`, `hood_open`, `rear_open`, `sunroof_open`, `wheels_spin`, `steer_sweep`, `lights_low`, `lights_high`, `lights_brake`, `lights_reverse`, `lights_fog`, `indicator_left`, `indicator_right`, `hazard`.

Sockets: eixos (wheel-set), lâmpadas (lights), aberturas de vidro com `attachGroup` do painel (glazing), escapamento/recarga/combustível/cofre (powertrain), bancos (seating).

## 7. Materiais

Pintura em três zonas (`lower`, `upper`, `detail`) com o acabamento e o envelopamento da base; vidros sem fundo escuro (o interior aparece); interior em plástico escuro e bancos em tecido, couro ou vinil. Mapas baked na CPU: cor, normal e metallicRoughness, iguais no viewport e no GLB ([materiais](../../materials/README.md)).

## 8. LODs e orçamento

| LOD | Orçamento (`CAR_TRIANGLE_BUDGET`) | Medido (máx. dos 14 presets) |
| --- | --- | --- |
| 0 | 36 000 | 22 169 |
| 1 | 18 000 | 11 783 |
| 2 | 9 000 | 6 393 |

## 9. Critérios de aceite

- [x] 14 presets × 3 LODs sem diagnóstico de erro e dentro do orçamento.
- [x] 200 receitas totalmente aleatórias × 3 LODs e 40 com comprimento travado sem erro de geometria.
- [x] 5 carrocerias × 2 contagens de porta: pivôs de porta com vidro, capô, abertura traseira certa, clipes e canais de luz.
- [x] Hierarquia de pivôs no GLB: posição mundial de cada peça = transform da peça; pneu sob o pivô de giro, que fica sob o de esterço.
- [x] Pose (`pose.set`) não altera receita nem histórico e descarta pivôs que deixam de existir.
- [x] Verificação visual WebGL (Chrome + SwiftShader): 3 carrocerias fechadas e abertas, 6 acabamentos, interior pelo para-brisa.
- [ ] Janelas laterais fixas (quarter) ainda ficam sobre pintura, sem furo.
- [ ] Revisão estética do mantenedor.

## 10. Testes

`tests/car.test.ts`, `tests/determinism.test.ts`, `tests/schema-and-validation.test.ts`, `tests/export-and-materials.test.ts`, `tests/commands.test.ts` (inclui pose e acoplamentos).
