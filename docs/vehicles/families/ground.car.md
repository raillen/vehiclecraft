# Ficha de família — `ground.car`

- **Prioridade:** P0 (fatia vertical)
- **Estado:** implementada — `generatorVersion` 1, estilo de carroceria **hatch** (sedã, SUV, esportivo e picape planejados como `car.bodyStyle`, P1)
- **Módulos compostos:** [wheel-set](../modules/wheel-set.md), [lights](../modules/lights.md), [glazing](../modules/glazing.md), [powertrain](../modules/powertrain.md)
- **Código:** `src/model/families/ground/car.ts`, `src/generators/ground/car/{body,details,generate}.ts`

## 1. Escopo

Carro de passeio com carroceria hatch de 3 ou 5 portas, do popular quadrado dos anos 1980–90 ao compacto moderno, hot hatch e elétrico urbano. Exterior completo: carroceria, cabine, caixas de roda, para-choques, grade, faróis/lanternas, vidros, retrovisores, frestas e maçanetas, placas, teto em dois tons, rack, aerofólio, escapamento ou tomada de recarga.

Fora do escopo do v1: interior, portas como peças móveis, suspensão, sedã/SUV/picape (P1, mesma família com `car.bodyStyle`).

## 2. Referências reais

| Modelo | Comprimento | Largura | Altura | Entre-eixos | Fonte |
| --- | --- | --- | --- | --- | --- |
| Fiat Uno (1ª geração, 1983) | 3645–3689 mm | 1549–1562 mm | 1405–1422 mm | 2362 mm | [Wikipedia: Fiat Uno](https://en.wikipedia.org/wiki/Fiat_Uno) |
| Renault Kwid | 3679–3740 mm | 1579 mm | 1478 mm | 2422 mm; vão livre 180 mm | [Wikipedia: Renault Kwid](https://en.wikipedia.org/wiki/Renault_Kwid) |
| Volkswagen Golf Mk7 (hatch) | 4255–4280 mm | 1791–1799 mm | 1435–1514 mm | 2619–2637 mm | [Wikipedia: Golf Mk7](https://en.wikipedia.org/wiki/Volkswagen_Golf_Mk7) |

Consequências para os limites: comprimento 3,30–4,50 m, largura 1,50–1,85 m, altura 1,35–1,70 m, entre-eixos 2,20–2,75 m, vão livre 0,10–0,25 m. Defaults (3,70 × 1,62 × 1,45 m, entre-eixos 2,40 m) ficam entre Uno e Kwid. Pneus pelo código ISO (ver [wheel-set](../modules/wheel-set.md)). Placa Mercosul 400 × 130 mm (Resolução CONTRAN 780/2019 — **a verificar** no texto oficial). Altura de faróis: ver nota de hipótese em [lights](../modules/lights.md).

## 3. Anatomia em partes

| `partId` | Tags | Dono | Motor |
| --- | --- | --- | --- |
| `body.lower` | body | ground.car | loft de estações com caixa de roda (ADR-08) |
| `body.greenhouse` | body | ground.car | loft da cabine (tumblehome, para-brisa, traseira) |
| `body.roof-cap` | body, roof | ground.car | caixa fina (só com `car.twoToneRoof`) |
| `body.bumpers` | bumper | ground.car | contorno arredondado extrudado em X |
| `body.wheel-liners` | body, liner | ground.car | torno parcial (meia-lua) por eixo |
| `body.door-trim` | body, trim | ground.car | frestas verticais + maçanetas (caixas) |
| `grille.frame`, `grille.insert`, `grille.bars` | grille | ground.car | painéis + frisos/barra |
| `body.mirrors`, `body.mirror-stalks` | mirror | ground.car | caixas (com `car.mirrors`) |
| `body.plates`, `body.plate-bands` | plate | ground.car | painéis 400 × 130 mm + faixa azul |
| `body.roof-rails` | roof-rails | ground.car | caixas (com `car.roofRails`) |
| `body.spoiler` | spoiler | ground.car | caixas (lip ou asa) |
| `wheel.{front,rear}.{left,right}.{tire,rim}` | wheel, tire/rim | wheel-set | torno + painéis |
| `lights.{headlamp,taillamp,fog}.{bezel,emitter,lens}` | lamp + papel | lights | painéis |
| `glazing.{backing,glass,frame}` | glazing | glazing | painéis |
| `powertrain.exhaust`, `powertrain.charge-port.{door,seam}` | exhaust / charge-port | powertrain | torno / painéis |

## 4. Parâmetros

### 4.1 Próprios (`car.*`)

| Chave | Tipo | Limites | Default | Random | Grupo |
| --- | --- | --- | --- | --- | --- |
| `car.lengthMeters` | float | 3,30–4,50 m (0,01) | 3,70 | triangular | dimensions |
| `car.widthMeters` | float | 1,50–1,85 m | 1,62 | triangular | dimensions |
| `car.heightMeters` | float | 1,35–1,70 m | 1,45 | triangular | dimensions |
| `car.wheelbaseMeters` | float | 2,20–2,75 m | 2,40 | triangular | dimensions |
| `car.frontOverhangRatio` | float | 0,45–0,65 (fração do balanço total) | 0,56 | triangular | dimensions |
| `car.groundClearanceMeters` | float | 0,10–0,25 m (0,005) | 0,15 | triangular | dimensions |
| `car.beltLineRatio` | float | 0,52–0,70 × altura | 0,62 | triangular | body |
| `car.windshieldRakeDegrees` | float | 40–68° da vertical | 56 | triangular | body |
| `car.tumblehomeRatio` | float | 0–0,25 | 0,12 | triangular | body |
| `car.noseShape` | part | rounded, wedge, boxy | rounded | weighted | body |
| `car.rearShape` | part | upright, sloped, kammback | upright | weighted | body |
| `car.doorCount` | part | 3, 5 | 5 | weighted | body |
| `car.grilleStyle` | part | slot, mesh, closed, bar | slot | weighted | body |
| `car.bumperStyle` | part | body-color, black-plastic, chrome | black-plastic | weighted | body |
| `car.spoiler` | part | none, roof-lip, wing | none | weighted | details |
| `car.archFlareMeters` | float | 0–0,05 m | 0 | triangular | body |
| `car.twoToneRoof` | bool | — | false | weighted (0,3) | details |
| `car.roofRails` | bool | — | false | weighted (0,25) | details |
| `car.mirrors` | bool | — | true | weighted (0,95) | details |
| `car.licensePlates` | bool | — | true | weighted (0,8) | details |

### 4.2 Herdados

- Base universal: todas as chaves `base.*` ([Fundação §1](../FOUNDATION.md)).
- `wheel-set` com overrides: `rimDiameterInches` 12–20 (default 14), `tireWidthMm` 135–265 (175), `tireAspectPercent` 30–80 (65), `boltCount` 3–6 (4).
- `lights`, `glazing`, `powertrain`: sem override.

Total: 51 parâmetros (20 próprios + 31 herdados).

### 4.3 Layout dimensional (`computeCarLayout`)

`overhang = L − WB`; `zFrontAxle = WB/2`, `zRearAxle = −WB/2`; `zNose = zFrontAxle + overhang × frontRatio`; `zTail = zRearAxle − overhang × (1 − frontRatio)`; `yBelt = H × beltRatio`; `zCowl = zFrontAxle − 0,10`; `zRoofFront = zCowl − (H − yBelt) × tan(rake)`; `zCabinRearBase = zTail + 0,06`; `zRoofRear = zCabinRearBase + (H − yBelt)(1 − vf) × tan(ângulo traseiro)` com ângulo 12° (upright), 50° (sloped), 38° + 30% de corte vertical (kammback). `halfTrack = W/2 − largura do pneu/2 − 0,02`; raio da caixa = raio do pneu + 0,035. Raio do canto dianteiro em planta: 0,32 (rounded), 0,22 (wedge), 0,10 (boxy); queda do capô: 0,13 / 0,21 / 0,05 m.

### 4.4 Regras semânticas

| Código | Condição | Campos relacionados |
| --- | --- | --- |
| `CAR_WHEEL_TOO_TALL` | topo da caixa (2R + 0,035) > min(cintura, capô no eixo) − 0,12 | rodas, altura, cintura, frente |
| `CAR_OVERHANG_TOO_SHORT` | balanço dianteiro < raio da caixa + 0,15 ou traseiro < raio + 0,12 | comprimento, entre-eixos, balanço, rodas |
| `CAR_TIRES_TOO_WIDE` | assoalho entre caixas < 0,90 m | largura do pneu, largura |
| `CAR_CABIN_TOO_SHORT` | teto < 0,60 m | para-brisa, traseira, comprimento, cintura, altura |
| `CAR_FLOOR_ABOVE_WHEELS` | vão livre ≥ 1,6 × raio do pneu | vão livre, rodas |
| `CAR_ELECTRIC_OPEN_GRILLE` (info) | elétrico com grade slot/mesh | grade, motorização |

## 5. Presets

| Id | Rótulo | Intenção | Estilo |
| --- | --- | --- | --- |
| `car.popular-classico` | Popular clássico | Uno-like: 3,65 m, quadrado, 3 portas, calota 155/70 R13 | PBR |
| `car.compacto-moderno` | Compacto moderno | Golf-like: 4,05 m, 5 portas, traseira inclinada, liga 5 raios 205/55 R16, metálico | PBR |
| `car.hot-hatch` | Hot hatch | Cunha, asa, alargadores, 225/40 R18, escape central duplo, teto preto | PBR |
| `car.eletrico-urbano` | Elétrico urbano | Kammback, grade fechada, LED fino, vidros faceados, tomada de recarga | Estilizado HQ |
| `car.aventureiro` | Aventureiro rural | Vão 0,21 m, uso misto 205/70 R15, rack, para-choques pretos, sujeira alta | PBR |
| `car.retro-ps1` | Hatch retrô PS1 | Popular em 64 px RGB555, faróis redondos | Retrô PS1 |
| `car.abandonado` | Popular abandonado | Ferrugem 0,75, desgaste 0,85, cromados, luzes apagadas | PBR |

## 6. Pivôs e sockets oferecidos

| Socket | Consumidor | Posição / regra |
| --- | --- | --- |
| `front`, `rear` (eixos) | wheel-set | z = ±WB/2, halfTrack; dianteiro esterçável ±35° |
| `lamp.head.{left,right}` | lights | fáscia em zNose; largura máx. min(0,36, metade da fáscia × 0,5); altura máx. ≤ 0,20 entre para-choque e capô; normal +Z |
| `lamp.tail.{left,right}` | lights | traseira em zTail; largura máx. min(0,32, ...); centro entre topo do para-choque e cintura; normal −Z |
| `lamp.fog.{left,right}` | lights | face do para-choque dianteiro, 0,09 × 0,07 m |
| `window.{windshield,rear}`, `window.{front-door,rear-door,quarter}.{left,right}` | glazing | cantos no plano exato da cabine; colunas A 0,08 m e C 0,11 m; 3 portas sem `rear-door` |
| `exhaust.{left,center,right}` | powertrain | sob o para-choque traseiro, y = vão + 0,05, direção −Z |
| `charge-port` | powertrain | lateral esquerda traseira, 0,20 m à frente da caixa traseira, 0,14 m abaixo da cintura |

Pivôs: 4 `wheel-spin` e 2 `wheel-steer` (do wheel-set). Âncoras de pivô do veículo: `ground-center` (0,0,0) e `rear-axle` (0,0,zRearAxle).

## 7. Materiais

Pintura (`paint-solid`/`paint-metallic` pelo acabamento universal) na cor primária: carroceria, cabine, retrovisores, aerofólio, grade fechada, tampa de recarga, para-choques `body-color`. Teto: cor secundária. Plástico texturizado na cor de acabamento: frestas, hastes, moldura da grade, rack, para-choques pretos. Caixas de roda: plástico #121314. Placas: plástico claro + faixa azul #1c3f94. Sub-seeds: `ground.car:{paint,trim,bumper,liner,grille,roof,plate,…}`.

## 8. LODs e orçamento

| LOD | Estações (corpo / arco / canto / arco de seção / cabine) | Orçamento | Medido (máx. dos presets, 03/12/2026) |
| --- | --- | --- | --- |
| 0 | 40 / 12 / 6 / 4 / 8 | 20 000 | 14 276 (pior caso pesado: 15 220) |
| 1 | 20 / 6 / 3 / 2 / 4 | 10 000 | 7 048 (8 152) |
| 2 | 10 / 3 / 2 / 1 / 2 | 5 000 | 3 596 (4 588) |

O estilo multiplica segmentos (retro-ps1 × 0,34). Porcas só em LOD0. Tempo de geração medido no Node: ≤ 25 ms (LOD0, primeira execução fria), ~7 ms LOD1.

## 9. Critérios de aceite

- [x] 7 presets × 3 LODs sem diagnóstico de erro e dentro do orçamento; cada LOD mais leve que o anterior.
- [x] 30 + 40 receitas aleatórias sem erro de geometria.
- [x] Comprimento, altura e largura da carroceria = parâmetros (± 1 cm); pneus tocam o chão (± 2 mm).
- [x] 4 pivôs de giro, 2 de esterço, origem dos nós = pivô.
- [x] Sockets: neblina só quando ligada; elétrico sem escapamento e com tomada.
- [x] GLB round-trip com hash de geometria idêntico.
- [x] Verificação visual WebGL (SwiftShader/headless Chrome): 4 presets × 3 vistas + traseira.
- [ ] Revisão estética do mantenedor.

## 10. Testes

`tests/car.test.ts` (aceite acima), `tests/determinism.test.ts` (isolamento de sub-seed), `tests/schema-and-validation.test.ts` (limites e regras), `tests/export-and-materials.test.ts` (GLB/JSON), `tests/commands.test.ts`.
