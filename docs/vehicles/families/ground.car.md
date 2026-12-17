# Ficha de família — `ground.car`

- **Prioridade:** P0 (fatia vertical)
- **Estado:** implementada — `generatorVersion` 25 (v0.4: proporções calibradas pelo [dossiê](../../research/dossie-pesquisa.md), perfil do teto do [ADR-13](../../decisoes/adr-13-perfil-lateral.md), rodas de cinco presets recalibradas na v16, módulo `chassis` e `powertrain` v5 na v17 — Fase 1 da física, módulo `suspension` v1 e fonte única de esterço na v18 — Fase 2 da física, `powertrain` v6 (`outputClass`, `gearingProfile`) na v19 — Fase 3 da física, fontes reais, estimador de Cd v1, motorização por preset, `Iz`, `metadata.physics` e correção da moldura do `glazing` v5 na v20 — Fase 4a da física, `powertrain` v7 (`engineLayout`) e som do motor sintetizado por carro na v21 (ADR-22), teto em cúpula e cabine maçã do Fusca na v22 (ADR-20), grade em colmeia vazada com Manifold na v23 (ADR-35, emenda 1), aros fundidos com janelas arredondadas (`wheel-set` v8) na v24, para-choques com nichos de neblina e recortes de escape cavados com Manifold na v25; receitas anteriores migram com aviso `RECIPE_MIGRATED`): hatch, sedã/cupê, perua, SUV e picape; 2 a 5 portas; painéis móveis, interior e canais de luz animáveis
- **Módulos compostos:** [wheel-set](../modules/wheel-set.md) v7, [lights](../modules/lights.md) v8, [glazing](../modules/glazing.md) v5, [powertrain](../modules/powertrain.md) v6, [chassis](../modules/chassis.md) v1, [suspension](../modules/suspension.md) v1, [seating](../modules/seating.md) v2
- **Código:** `src/model/families/ground/car/{index,schema,layout,archetypes,physics,drivetrain,aero,physics-summary,proportions}.ts`, `src/generators/ground/car/{sections,body,details,interior,generate}.ts`
- **Decisões:** [ADR-08](../../decisoes/adr-08-carroceria-loft.md), [ADR-09](../../decisoes/adr-09-animacao-pivos-luzes.md), [ADR-10](../../decisoes/adr-10-aleatoriedade-coerente.md), [ADR-11](../../decisoes/adr-11-estilos-portas-paineis.md); pesquisa em [vehicle-references](../../research/vehicle-references.md)

## 1. Escopo

Carro de passeio em cinco carrocerias (`car.bodyStyle`): hatch (3/5 portas), sedã (2/4 — o cupê é o sedã de 2 portas), perua e SUV (3/5) e picape (cabine simples 2 / dupla 4, com caçamba). Quatro épocas de desenho (`car.era`) guiam o sorteio coerente. Exterior completo, interior básico (painel, volante, bancos, forro) visível pelos vidros e portas abertas, e partes animáveis: portas, capô, porta-malas/tampa/caçamba, teto solar, esterço e giro das rodas, luzes por função.

Fora do escopo do v2: suspensão visível (sem geometria na v1), limpadores, capota dobrável animada (§4.6), recortes não convexos nas janelas laterais fixas (ver §9). Teto aberto (conversível, targa) e cockpit aberto têm regras próprias (§4.6).

## 2. Referências reais

| Modelo | Comprimento | Largura | Altura | Entre-eixos | Fonte |
| --- | --- | --- | --- | --- | --- |
| Fiat Uno (1ª geração, 1983) | 3645–3689 mm | 1549–1562 mm | 1405–1422 mm | 2362 mm | [Wikipedia: Fiat Uno](https://en.wikipedia.org/wiki/Fiat_Uno) |
| Renault Kwid | 3679–3740 mm | 1579 mm | 1478 mm | 2422 mm; vão livre 180 mm | [Wikipedia: Renault Kwid](https://en.wikipedia.org/wiki/Renault_Kwid) |
| Volkswagen Golf Mk7 (hatch) | 4255–4280 mm | 1791–1799 mm | 1435–1514 mm | 2619–2637 mm | [Wikipedia: Golf Mk7](https://en.wikipedia.org/wiki/Volkswagen_Golf_Mk7) |
| Volkswagen Fusca (Beetle) | 4079–4140 mm | 1539–1585 mm | 1500 mm | 2400–2420 mm | [Wikipedia: Volkswagen Beetle](https://en.wikipedia.org/wiki/Volkswagen_Beetle) |
| Mini Mk1 (clássico) | 3054 mm | 1410 mm | 1346 mm | 2036 mm | [Wikipedia: Mini](https://en.wikipedia.org/wiki/Mini) |
| Mini Hatch R50 | 3627 mm | 1689 mm | 1420 mm | 2466 mm | [Wikipedia: Mini Hatch](https://en.wikipedia.org/wiki/Mini_Hatch) |
| Volkswagen Gol G2 ("bolinha") | 3830 mm | 1640 mm | 1420 mm | 2470 mm | [Wikipedia: Volkswagen Gol](https://en.wikipedia.org/wiki/Volkswagen_Gol) |
| Ford Ka Mk1 | 3620–3650 mm | 1631–1695 mm | 1368–1409 mm | 2452 mm | [Wikipedia: Ford Ka](https://en.wikipedia.org/wiki/Ford_Ka) |
| Peugeot 206 | 3835 mm | 1652 mm | 1428 mm | 2442 mm | [Wikipedia: Peugeot 206](https://en.wikipedia.org/wiki/Peugeot_206) |
| Peugeot 205 | 3705 mm | 1562–1572 mm | 1350–1376 mm | 2420 mm | [Wikipedia: Peugeot 205](https://en.wikipedia.org/wiki/Peugeot_205) |
| Nissan Skyline R34 GT-R | 4600 mm | 1785 mm | 1360 mm | 2665 mm | [Wikipedia: Nissan Skyline GT-R](https://en.wikipedia.org/wiki/Nissan_Skyline_GT-R) |
| Chevrolet Opala (cupê) | 4575–4847 mm | 1758–1766 mm | 1384 mm | 2667 mm | [Wikipedia: Chevrolet Opala](https://en.wikipedia.org/wiki/Chevrolet_Opala) |
| Mazda RX-7 FD | 4285 mm | 1760 mm | 1230 mm | 2446 mm | [Wikipedia: Mazda RX-7](https://en.wikipedia.org/wiki/Mazda_RX-7) |
| Toyota GR Yaris | 3995 mm | 1805 mm | 1455 mm | 2560 mm | [Wikipedia: Toyota GR Yaris](https://en.wikipedia.org/wiki/Toyota_GR_Yaris) |

Consequências para os limites: comprimento 2,90–5,20 m, largura 1,38–1,92 m, altura 1,20–1,85 m, entre-eixos 2,00–3,20 m, vão livre 0,10–0,27 m (o Mini Mk1 e o RX-7 FD puxaram os mínimos, [ADR-20](../../decisoes/adr-20-silhuetas-classicas.md)). Defaults (3,70 × 1,62 × 1,45 m, entre-eixos 2,40 m) ficam entre Uno e Kwid. Pneus pelo código ISO (ver [wheel-set](../modules/wheel-set.md)). Placa Mercosul 400 × 130 mm (Resolução CONTRAN 780/2019 — **a verificar** no texto oficial). Altura de faróis: ver nota de hipótese em [lights](../modules/lights.md).

## 3. Anatomia em partes

| Grupo | `partId` (exemplos) | Dono | Motor |
| --- | --- | --- | --- |
| Carroceria fixa | `body.lower`, `body.greenhouse`, `body.front-face`, `body.rear-face`, `body.bumpers` | ground.car | loft de estações com furos onde há painel móvel ou vidro (ADR-08, ADR-11); para-choques por varredura em planta |
| Painéis móveis | `door.<linha>.<lado>.skin[-1]`, `hood.skin`, `hatch.skin`, `trunk.skin`, `tailgate.skin` | ground.car | o mesmo loft recortado por faixa de índice, com fresta de 2,2 mm (`SHUT_LINE_GAP_METERS`; entre duas portas cada uma cede metade) e casca interna |
| Detalhes | grade, placas, retrovisores, maçanetas, molduras, forros de caixa de roda, rack, aerofólio, teto solar | ground.car | painéis, varredura, torno |
| Grade em colmeia | `grille.insert` vazado + `grille.radiator` (só `grilleStyle = mesh` no LOD 0; LOD 1 e 2 usam placa com textura `grille-mesh`, por orçamento) | ground.car | sólido Manifold: placa − furos hexagonais (furo 14,5 mm de raio, parede 4 mm, borda 6 mm), radiador 55 mm atrás (ADR-35, emenda 1) |
| Interior | `interior.dash`, `interior.headliner`, volante, assoalho | ground.car | painéis + casca interna |
| Bancos | `seating.*` | seating | painéis arredondados |
| Rodas | `wheel.<eixo>.<lado>.{tire,rim,disc,caliper}` | wheel-set | torno + painéis |
| Luzes | `lights.<função>.<lado>.{bezel,emitter,lens}` | lights | painéis; emissores com origem no próprio centro |
| Vidros | `glazing.<grupo>.{glass,frame,backing}` | glazing | contorno convexo; vidro de painel móvel vai no grupo do painel |
| Motorização | escapamento, tomada de recarga, bocal de combustível, cofre | powertrain | torno / painéis |

## 4. Parâmetros

### 4.1 Próprios (`car.*`)

¹ Disponibilidade depende de outros campos (ADR-11): 2/4 portas só sem tampa traseira (sedã, picape); 3/5 só com tampa (hatch, perua, SUV); `kammback` só em hatch e SUV; `fastback` só em hatch, sedã e SUV (perua e picape → `sloped`); `pontoon` só em hatch e sedã. Card indisponível aparece desabilitado com a explicação; comandos de edição aplicam `normalizeCarParameters` (2↔3, 4↔5, kammback→upright, fastback→sloped, pontoon→integrated) antes de validar.

² Silhuetas clássicas do [ADR-20](../../decisoes/adr-20-silhuetas-classicas.md): fora do sorteio (peso 0 ou `randomPolicy: fixed`); em 0 / `integrated` a geometria é a de antes.

| Chave | Rótulo | Tipo | Valores |
| --- | --- | --- | --- |
| `car.bodyStyle` | Carroceria | part | `hatch`, `sedan`, `wagon`, `suv`, `pickup` |
| `car.era` | Época de design | part | `sixties`², `eighties`, `nineties`, `two-thousands`, `modern` |
| `car.doorCount` | Portas | part | `2`¹, `3`¹, `4`¹, `5`¹ |
| `car.lengthMeters` | Comprimento | float | 2,9–5,2 m |
| `car.widthMeters` | Largura | float | 1,38–1,92 m |
| `car.heightMeters` | Altura | float | 1,2–1,85 m |
| `car.wheelbaseMeters` | Entre-eixos | float | 2,0–3,2 m |
| `car.frontOverhangRatio` | Balanço dianteiro | float | 0,4–0,65 fração |
| `car.groundClearanceMeters` | Vão livre | float | 0,1–0,27 m |
| `car.dashToAxleMeters` | Painel ao eixo (dash-to-axle) | float | 0–0,6 m (padrão 0,32) |
| `car.beltLineRatio` | Linha de cintura | float | 0,52–0,72 fração |
| `car.windshieldRakeDegrees` | Inclinação do para-brisa | float | 40–68 ° |
| `car.tumblehomeRatio` | Afinamento da cabine | float | 0–0,25 fração |
| `car.rearShape` | Traseira | part | `upright`, `sloped`, `kammback`¹, `fastback`¹ ² |
| `car.roofArchPct` | Arco do teto | int | 0–100 % (padrão 0; 100 = teto tangente ao para-brisa e ao vidro traseiro)² |
| `car.deckLengthMeters` | Tampa do porta-malas | float | 0,3–0,95 m |
| `car.roofType` | Tipo de teto / capota | part | `hardtop`, `convertible-open`¹, `convertible-soft`¹, `targa`¹, `open-cockpit`¹ |
| `car.noseShape` | Frente | part | `rounded`, `wedge`, `boxy`, `domed`², `aero-formula`¹, `vintage-brass`¹ |
| `car.fenderStyle` | Para-lamas | part | `integrated`, `pontoon`¹ ² (separados com estribo, faróis sobre os para-lamas) |
| `car.hoodStyle` | Capô | part | `stock`, `power-dome`, `twin-scoop`, `vented-tuner`, `carbon-tuner` |
| `car.characterLine` | Linha de caráter | part | `smooth`, `crease`, `sculpted`, `channel` |
| `car.grilleStyle` | Grade | part | `slot`, `mesh`, `closed`, `bar`, `twin-kidney`, `vintage-vertical` |
| `car.bumperStyle` | Para-choques | part | `body-color`, `black-plastic`, `chrome`, `tuner-splitter`, `vintage-bar` |
| `car.sideSkirtStyle` | Saias laterais | part | `none`, `sport-blade`, `tuner-vented`, `wide-aero` |
| `car.cladding` | Proteções de caixa de roda | part | `none`, `rocker`, `full` |
| `car.moldingStyle` | Frisos laterais | part | `era-default`, `none`, `chrome-spear`, `black-rub`, `sport-blade` |
| `car.spoiler` | Aerofólio | part | `none`, `roof-lip`, `ducktail`, `wing`, `gt-wing`, `formula-wing` |
| `car.sunroof` | Teto solar | part | `none`, `sliding`, `panoramic` |
| `car.archFlareMeters` | Alargador de para-lama | float | −0,025…+0,055 m (flange cheio até a ponta) |
| `car.twoToneRoof` | Teto em dois tons | bool | sim/não |
| `car.roofRails` | Rack de teto | bool | sim/não |
| `car.mirrors` | Retrovisores | bool | sim/não |
| `car.mirrorStyle` | Retrovisor | part | `classic`, `aero` |
| `car.handleStyle` | Maçanetas | part | `pull`, `flush` |
| `car.licensePlates` | Placas | bool | sim/não |

### 4.2 Herdados

- Base universal: 12 chaves `base.*`, incluindo **acabamento da pintura** (brilhante, metálica, perolizada, acetinada, fosca, cromo, camaleão) e **envelopamento** (liso, faixas, faixa lateral, duas cores, degradê, fibra de carbono, camuflado) — [Fundação §1](../FOUNDATION.md), [materiais](../../materials/README.md).
- `wheel-set` v8 (aro fundido com janelas arredondadas no LOD0; pneu fechado com talão no flange do aro; calota sempre dentro do pneu; 10 estilos de aro incluindo raios duplos, borda profunda, turbofan aero, raiados clássicos e 8 raios estilo Minilite; ISO do pneu; offset ET e pneu traseiro mais largo (stagger) com bitola traseira própria; 4 bandas de rodagem incluindo semi-slick; acabamento, profundidade do aro, cor da pinça, faixa branca), `lights` v8 (12 estilos de lanterna traseira, incluindo a barra de ponta a ponta na tampa; barra de luz dianteira `lightBarFront`; largura, altura e altura do centro do farol limitadas pela fáscia; largura da lanterna; DRL `eyebrow`, `four-point` e `light-bar`; LED fino abaixo de 75 mm; 6 formatos de farol incluindo escamoteável `popup` estilo RX-7 com bolsão recortado no bico, tampa rente e pivô `headlamps`; 12 formatos de lanterna traseira, 8 deles novos e com a barra traseira `full-bar` que cruza a tampa e abre com ela — [pesquisa](../../research/lanternas.md); DRL; neblina), `glazing` v5, `powertrain` v7 (5 layouts de escapamento incluindo quádruplo GT e canhão JDM com recessos embutidos no para-choque; posição do motor e eixo de tração, que alimentam a massa e o CG; classe de motor e perfil de marchas, que alimentam o dinamômetro e o deslocamento de massa; arranjo do motor, que alimenta o som sintetizado do carro), `chassis` v1 (estrutura e ajuste de massa), `suspension` v1 (tipos dianteiro e traseiro, classe de curso, frequência de rodagem e razão de amortecimento; fonte única de esterço `CAR_MAX_STEER_DEGREES` e aviso `CAR_SUSPENSION_ARCH_CLASH`), `seating` v2 (altura do ponto H com avisos de teto e de faixa por carroceria) e v1 (incluindo banco dianteiro inteiriço `bench` para 6 lugares `3+3` em sedã, perua, SUV e picape).

Total: 113 parâmetros (54 próprios + 59 herdados), medidos por `family.describe`.

### 4.3 Sorteio coerente (ADR-10)

`car.bodyStyle` e `car.era` são sorteados primeiro; comprimento, entre-eixos (fração do comprimento), altura, largura, vão livre e balanço vêm do envelope da carroceria; inclinação do para-brisa, cintura, afinamento e aro vêm do envelope da época; pesos de grade, para-choque, frente e retrovisor também dependem da época. Tabelas em `src/model/families/ground/car/archetypes.ts`.

### 4.4 Layout dimensional

`computeCarLayout` (`src/model/families/ground/car/layout.ts`) converte as medidas em cotas: eixos a ±entre-eixos/2, nariz e cauda pelos balanços, cintura pela fração da altura, base do para-brisa (`zCowl`) recuada do eixo dianteiro pelo dash-to-axle, teto pelas linhas do para-brisa e da traseira, vãos de porta (`doors`), abertura traseira (`rearOpening`: hatch, trunk ou tailgate), caçamba (`bed`) e arredondamentos de frente, queixo e traseira. As seções transversais ficam em `src/generators/ground/car/sections.ts`. O código é a fonte das fórmulas; esta ficha não as repete para não envelhecer.

Regras de desenho da v3 (cada uma com a origem no comentário do código):

| Regra | Valor | Fonte |
| --- | --- | --- |
| Base do para-brisa (cowl) | 24–36 % do comprimento a partir da frente (`dashToAxle` padrão 0,32 m; sorteio por carroceria) | dossiê Apêndice C.2 |
| Borda do capô | 52–70 % da altura; queda = fração da altura por frente (`HOOD_DROP_FRACTION`) | dossiê Apêndices B.1/C.2 |
| Nariz em vista lateral | quarto de elipse (alcance × queda, `ellipseRollAt`): a fáscia inclina para trás | capturas v0.4 |
| Nariz em planta | quarto de elipse (`noseCornerWidth` até 50 % da meia-largura), curvatura mínima 3 cm | capturas v0.4 |
| Seção lateral | barril: recolhe 4–5 cm até a soleira e 1,6 cm até o ombro; ombro 3–6,4 cm por época; cabine recuada do ombro (`greenhouseInset`) | capturas v0.4 |
| Para-choque | altura por época (0,17 m anos 80 → 0,30 m atual) e faróis numa corda da planta | dossiê Apêndice B.2 |
| Faixa pintada acima do vidro traseiro | 4 cm medidos ao longo do vidro (`REAR_HEADER_BAND`): medida no comprimento do carro, ela comia o vidro quase vertical da picape e da perua | `tests/fitment.test.ts` |
| Vão dos pés | a caixa de roda dianteira acompanha a cava inteira, mesmo atrás da parede corta-fogo, e desce até o carpete; um painel por lado fecha o espaço entre ela e a porta, com a borda a 14 mm da lataria | `tests/fitment.test.ts` |
| Vidro traseiro do sedã | 48° (reto) / 58° (inclinado) da vertical | dossiê Apêndice C.2 |
| Perfil do teto | ápice (`zRoofApex`) a 46–51 % do comprimento ou logo atrás do para-brisa; queda até o vidro traseiro de 2,5–8,5 % da altura da cabine por carroceria × traseira (`ROOF_PROFILE`); filetes de Hermite C¹ | [ADR-13](../../decisoes/adr-13-perfil-lateral.md), dossiê Apêndice C.2 ⚠️ |
| Faróis e lanternas | embutidos: `body.lower`, `body.front-face`, `body.rear-face` e `body.bumpers` recortados pelo contorno da lâmpada (corte em prisma) | revisão do mantenedor |
| Fáscia em faixas | grade entre placa e nariz; placa no topo do para-choque; entrada de ar e difusor abaixo da placa | revisão do mantenedor |
| Nichos e recortes do para-choque (v25, ADR-35) | no LOD0 a casca de cada para-choque é cavada com Manifold: um nicho por bolsa de neblina na frente (quando a fáscia tem largura para as bolsas) e um recorte por ponteira atrás, só nos sockets que `describePowertrainFeatures(...).exhaustSlots` lista (nenhum no elétrico; centro no `center-twin`). O fundo fica 2 mm à frente da linha da carroceria (`zNose`/`zTail`), coberto por um forro escuro, então a profundidade é a saliência da casca menos 2 mm (≈ 13–22 mm). LOD1/2 mantêm as placas escuras rasas, agora também só onde há ponteira. Custo: +120 a +250 triângulos por carro no LOD0 | `tests/solid.test.ts` |
| Peças internas | vedações, pisos e anteparas seguem a pele real (`skinHalfWidthAt`) | `tests/fitment.test.ts` |
| Deformações (ADR-14, DrivAerNet++) | `archFlareMeters` (para-lama, −25…+55 mm: flange cheio de cada roda até a ponta do carro, some 0,6 m para dentro, rumo às portas, e 75 % no ombro), `pillarThicknessPct` (colunas A/B/C), `diffuserAngleDegrees` (assoalho sobe entre as rodas traseiras, com aletas), `rampAngleDegrees` (base do para-choque traseiro sobe), `trunklidAngleDegrees` + `trunklidCurvature` (tampa do sedã), `frontBumperCurvature` + `frontBumperLengthMm`, `rearWindowLengthMm`; mais `archClearanceMm` e `beltRiseMm`. Todas `fixed` menos o para-lama; padrão 0 = forma anterior | [ADR-14](../../decisoes/adr-14-deformacoes-carroceria.md), `tests/body-morphs.test.ts` |
| Vinco sob o ombro (ADR-08, emenda 2) | onde o capô ou a tampa cai (para-lama, bico, cauda) a faixa do vinco (`crease`/`creaseTop`) acompanha o ombro: o topo da faixa fica ≥ 20 mm sob o início do ombro (curva suave a partir de 30 mm de folga, sem quina) e a faixa encolhe de 65 para até 22 mm; nenhum segmento do perfil lateral passa de 45° da vertical. Antes, `ascending()` espremia vinco, topo e ombro numa folga de 4 mm e deixava um degrau quase horizontal (65–79°) no canto do para-lama sobre o farol, pior com `car.characterLine`. Nas portas nada muda | `tests/crease-profile.test.ts` |
| Base da cabine no fim da cauda (ADR-08, emenda 3) | a parede pintada da cabine (quadros laterais e estações do teto) é o plano dos vidros segurado por dentro do T1 da carroceria sob ela (`greenhouseWallX` = `min(greenhouseSideX(y), beltShelfHalfWidthAt(z))`): onde a planta arredonda no canto da cauda a base recua junto, até 11,3 mm nos primeiros ≈ 3 cm do hatch/perua/SUV (antes a cabine passava da carroceria por isso). Vidros ficam no plano exato e longe dessa zona; fora dela nada se move | `tests/crease-profile.test.ts` |
| Coroa do capô e do teto (ADR-08, emenda 5) | curva contínua `profundidade · h(u)` (`crown.ts`; `h` e `h'` valem 0 no centro, `h'(1) = 0` na borda: tangente ao arco do ombro e ao arco do canto do teto) em vez de 3 e 2 pontos; centro em `yTop`, borda `HOOD_CROWN` (34 mm, capô) / `ROOF_CROWN` (20 mm, teto) abaixo, nenhuma fresta se move. Amostras por curvatura: capô 10 segmentos no LOD 0 (5 / 3 nos LODs 1 / 2), teto 6 (3 / 2); no LOD 0 a dobra entre segmentos fica ≤ 1,4° (limite 3°), a flecha ≤ 0,45 mm (limite 0,5) e o primeiro segmento a ≤ 1° do arco (2,1° no pilar pintado da tampa do hatch). O topo da seção do corpo passa a ter `crownSegments + 1` pontos (`lowerIndices(arc, crown).last`), o do teto `crownSegments` depois do arco; o convés do porta-malas/tampa traseira segue plano e a caçamba reparte os pontos pelas retas do piso. Para-brisa e vidro traseiro seguem a coroa ponto a ponto (26 cantos; 22 no vidro do hatch), sem fresta nova | `tests/crown-profile.test.ts` |
| Estações da carroceria (ADR-08, emenda 4) | nenhuma fatia de loft abaixo de 5 mm (as estações de painel e de cabine são fundidas por prioridade; as que definem frestas e aberturas ficam inteiras); uma estação por z (as chaves das duas laterais e do pilar B repetiam); nenhum vértice sem triângulo (`compactUnusedVertices`); cantos da planta no nariz e na cauda com a primeira estação onde o canto começa e as demais espaçadas pela **flecha** das facetas (≤ 0,55 mm de desvio do contorno real, na escala do LOD), que dá dobras de ≈ 7–11° nos cantos redondos e poucas estações nos cantos miúdos; os últimos 12 mm antes de uma tampa aceitam fatias de 3 mm; o teto, entre os dois filetes do friso, tem as fatias graduadas para que a normal fique a ≤ 0,25° da superfície (medido ≤ 0,24°); as aberturas das janelas continuam recortadas na amostragem antiga do friso do teto, porque o módulo `glazing` escolhe o estilo da moldura pelo número de cantos da abertura | `tests/station-spacing.test.ts`, `tests/seam-shading.test.ts` |
| Profundidade da linha de caráter | `eraCrease` limitado a 18 mm (`MAX_CREASE_METERS`, o que a margem da estufa `greenhouseInset` prevê): a época atual somava 4 mm e levava `sculpted` a 20 mm | `tests/crease-profile.test.ts` |
| Fresta do pilar B | cada porta cede `SHUT_LINE_GAP_METERS` ao corpo e metade dela à porta vizinha, então a fresta entre portas mede 2,2 mm como todas (eram 4,4 mm; `doorEdgeGaps` em `body/panels.ts`) | `tests/crease-profile.test.ts` |
| Sombreamento da carroceria (ADR-08, emenda) | normal de vértice ponderada pelo ângulo da face (não pela área) e soldada entre painéis: vértices de peças vizinhas a ≤ 4,6 mm com ≤ 25° de diferença, e duplicatas da mesma peça no mesmo ponto (paredes do loft), recebem a mesma normal; aresta mais viva que 25° (cinturão, base do para-brisa, parede do poço da roda) e painéis planos de fechamento ficam como estão. Só normais mudam: posições e índices da pele não (as cascas internas, deslocadas pela normal, mexem até ~9 mm) | `tests/seam-shading.test.ts` |
| Planta em gota (ADR-14) | `noseTaperPct` (−2…+10 %) e `tailTaperPct` (−1…+10 %): termo quadrático da meia-largura que começa 4 cm depois da caixa de roda (nada muda sobre os arcos nem entre os eixos); positivo soma afinamento, negativo alivia o de série; limitado a 45° no fim, a ponta do nariz ≥ 0,60 m e, em hatch/perua/SUV, ao que a base dos vidros deixa (`CAR_NOSE_TAPER_LIMITED`, `CAR_TAIL_TAPER_LIMITED`, avisos). `A_Car_Green_House_Angle` do DrivAerNet não implementado (ADR-14) | [ADR-14](../../decisoes/adr-14-deformacoes-carroceria.md), `tests/plan-taper.test.ts` |
| Retrovisores e maçanetas (ADR-19, DrivAerNet++ C/F) | `mirrorYawDegrees` (±20°: a cabeça gira inteira em torno da dobradiça da base; + = ponta para trás), `mirrorShiftForwardMm` (−40…+60) e `mirrorShiftUpMm` (−10…+40) movem só a cabeça e o braço, a base não sai do lugar; `handleThicknessMm` (−20…+30, projeção), `handleShiftForwardMm` (±50) e `handleShiftUpMm` (±30) deslizam a maçaneta e a concha sobre a pele real da porta (a concha tem o anel de trás 0,5 mm atrás da pele em todo vértice, as arestas a ≤ 1,2 mm dela e a face 2 mm sobre ela, em repouso também: cada vértice da concha e da alça lê a pele no seu lugar da porta e a face é um leque a partir de um vértice no meio, também sobre a pele; a alça dobra uns 2° com ela); para cima a maçaneta para onde o ombro começa, medido em todas as portas. O pé do retrovisor apoia na cintura e na superfície real da cabine (a vela segue a coluna do para-brisa; carro aberto leva um calço). Todas `fixed`, padrão 0 = pose neutra | [ADR-19](../../decisoes/adr-19-retrovisores-macanetas.md), `tests/mirrors-handles.test.ts` |
| Rodas | bitola por eixo: cada pneu fica 12 mm para dentro da lateral (o traseiro largo recua o cubo); caixas e assoalho usam a face interna mais interna (`wheelInnerFaceX`); `CAR_WHEEL_POKE` (aviso) quando o ET joga o pneu para fora da lataria; o sorteio usa ET 28–45 | `tests/wheels.test.ts` |

Verificação visual: `node scripts/capture.mjs` (vistas ortográficas `side`/`front`/`back`/`top` comparáveis a blueprint).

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
| `CAR_HANDLE_UP_LIMITED` (aviso, emitido na geração) | `handleShiftUpMm` acima de onde a porta é plana: a maçaneta sobe só até o começo do ombro |
| `CAR_MASS_OUT_OF_CLASS` (aviso) | massa derivada fora da faixa da classe |
| `CAR_SUSPENSION_ARCH_CLASH` (aviso) | `car.archClearanceMm` abaixo do vão mínimo da classe de curso |
| `CAR_CD_OUT_OF_SCOPE` (aviso) | monoposto, cockpit aberto ou réplica pioneira fora do estimador de Cd v1 (usa CdA fixo `0,67 m²`) |
| `CAR_CD_HIGH` (aviso) | Cd estimado > `0,45` (ex.: SUV quadrado) |

### 4.6 Teto aberto: conversível, targa e cockpit

Regras tiradas de carros reais; o código as aplica em `roofAvailable` (`schema.ts`), em `normalizeCarParameters` e em `buildRearDeckCover` (`details/rear.ts`) e `buildSpecialBodyDetails` (`details/special.ts`). Fontes: [Conversível](https://en.wikipedia.org/wiki/Convertible) (a capota dobrável se guarda atrás dos bancos; a cobertura tonneau esconde o mecanismo; o conversível de 4 portas é raro: Lincoln Continental 1961–67, Cadillac Série 62 1940–41, Jeep Wrangler Unlimited, Ford Bronco), [Targa](https://en.wikipedia.org/wiki/Targa_top) (arco de proteção de largura total atrás dos bancos; vidro traseiro normalmente fixo; o painel do teto sai inteiro: 911 Targa 1966, Honda CR-X del Sol), [Honda CR-X del Sol](https://en.wikipedia.org/wiki/Honda_CR-X_del_Sol) (2 portas, 2 lugares; painel de alumínio de ~11 kg que se guarda no porta-malas) e [Fórmula 1](https://en.wikipedia.org/wiki/Formula_One_car) (um lugar, cockpit aberto; o motor e o airbox ficam atrás do piloto).

| Teto | Regra de carro real | Disponível quando |
| --- | --- | --- |
| `convertible-open` (capota recolhida) | A capota dobrada fica atrás dos últimos bancos, sob uma cobertura ao nível da cintura, até a linha do porta-malas; os arcos santantônio ficam logo atrás dos encostos. Nada fica sobre um banco ocupável. | Sedã, Hatch ou SUV com **2 portas laterais** (sedã 2, hatch/SUV 3) |
| `convertible-soft` (capota de lona levantada) | Mesmo carro, capota fechada: mantém o banco traseiro | idem |
| `targa` | Painel removível sobre os bancos dianteiros; o arco estrutural fica **atrás dos encostos** (largura de 14 cm, da cintura de um lado à do outro) e a traseira segue fixa | idem |
| `open-cockpit` | Só o monoposto (frente `aero-formula`: um lugar, cobertura do motor, airbox atrás do capacete e nadadeira dorsal) e a réplica de 1900 (frente `vintage-brass`) | Sedã ou Hatch com 2 portas laterais **e** uma dessas duas frentes |

Antes × depois da disponibilidade: antes, conversível, capota de lona e targa valiam para Sedã, Hatch e SUV com qualquer número de portas, e o cockpit aberto para Sedã e Hatch com qualquer frente. Um hatch de 5 portas conversível punha a cobertura sobre o banco traseiro, o targa deixava um painel solto entre as portas dianteiras e traseiras e a vedação do portal traseiro ficava no ar. Agora uma escolha fora da regra é erro de validação (`PARAM_CHOICE_UNAVAILABLE`, com a dica em português) e, em qualquer edição, `normalizeCarParameters` devolve o teto rígido (trocar para 4/5 portas, perua, picape ou outra frente tira o teto aberto). O conversível de 4 portas (Continental, Wrangler) **não é suportado**: exigiria uma fileira de bancos traseiros sob a cobertura; fica como candidato a um módulo próprio se um dia houver família de limusine ou utilitário aberto.

Geometria (código = fonte das fórmulas):

- **Atrás do último banco.** Os bancos dianteiros alcançam `FRONT_SEAT_BACK_REACH` (0,47 m) atrás do centro da almofada; `frontSeatBackZ(layout)` dá esse z. A cobertura (`buildRearDeckCover`) vai de 2 cm atrás disso até a linha do porta-malas (`zCabinRearBase`), apoiada nas paredes da cintura; nada da capota recolhida, do airbox ou dos arcos passa dali para a frente. Sem banco traseiro no conversível aberto (a cobertura ocupa o lugar dele).
- **Banco traseiro entre as caixas de roda.** `rearBenchMeetsWheelArch(layout, floorY, benchZ)` diz se o encosto alcança o arco traseiro visto de lado; se sim, o soquete `seat.rear` para a `WHEEL_TUB_CABIN_CLEARANCE` (34 mm) da face interna do pneu, no mesmo x do carpete (`tests/fitment.test.ts`).
- **Santantônio** (dois arcos tubulares cromados) com as pernas cravadas na cobertura, 3,5 cm atrás da borda dianteira dela; os calombos (`body.special-paint`) assentam sobre a cobertura logo atrás dos encostos.
- **Monoposto.** Cobertura do motor da cintura à cauda; airbox alto na frente (boca de admissão voltada para a frente, acima do capacete), nadadeira dorsal que sai do topo do airbox e só desce até a asa traseira (perfil da barbatana de 2008–2010: o airbox é o ponto mais alto, sem vale nem nova subida; `tests/roof-types.test.ts`).
- **Targa.** `targaArchZ(layout)` = centro do arco, logo atrás dos encostos (e nunca atrás do fim do teto fixo); a borda traseira do painel removido é a borda dianteira do arco (estação própria no loft da cabine).
- **Vedação do portal traseiro** (`interior.aperture-seals`): só existe com teto fixo atrás dela (em hatch/SUV, não no conversível aberto).

**Lacuna registrada (animação).** A capota de lona não tem pivô nem clipe de dobra. Uma peça rígida não cabe recolhida em 0,5 m (a capota levantada tem 1,2–1,6 m); dobrar exige duas barras articuladas (pivôs com `parentPivotId`) e um `PivotRole` novo (`roof-fold`), ou seja, mudança de contrato e ADR próprio. Hoje o estado fechado e o aberto são as duas escolhas do parâmetro (`convertible-soft` e `convertible-open`).

Testes: `tests/roof-types.test.ts` (disponibilidade e acoplamento, peça solta, recolhimento atrás do encosto, arco do targa, extremos × LOD).

## 5. Presets

**Em calibração (13/12/2026):** `car.fusca`, `car.mini-classico`, `car.peugeot-205`, `car.gol-bolinha`, `car.ka-classico` e `car.peugeot-206` levam `calibrating: true` (função `calibrating` em `presets.ts`). Sobrepostos ao blueprint, ainda ficam longe do carro real. `preset.list` lista os seis com a marca; `preset.apply` recusa com `COMMAND_INVALID_INPUT` em `presetId`, sem mudar a receita. Na grade, o card aparece esmaecido, com o selo "Em calibração", e não aceita clique. `preset.preview`, o golden e os testes continuam gerando os seis. Para liberar um preset, basta tirar a chamada `calibrating(...)`.

29 presets oficiais em `src/model/presets.ts` (o estúdio abre em `car.evo-sedan`, `INITIAL_PRESET_ID`), categorizados em `base`, `urbano`, `esportivo`, `classico`, `utilitario` e `especial`:
- `car.base` (Carro base), `car.evo-sedan` (Sedã esportivo, proporções do Mitsubishi Lancer Evolution X, pintura limpa; carro inicial)
- `car.popular-classico`, `car.compacto-moderno`, `car.hot-hatch`, `car.tuner-rx7` (Tuner Pop-Up RX-7), `car.conversivel-roadster` (Roadster conversível), `car.eletrico-urbano`, `car.aventureiro`, `car.sedan-familiar`, `car.cupe-classico`, `car.perua` (Perua 6 lugares), `car.suv-urbano`, `car.picape-cabine-dupla`, `car.picape-trabalho`, `car.envelopado`, `car.formula-1` (Fórmula 1 Monoposto), `car.pioneiro-1900` (Pioneiro clássico 1900), `car.retro-ps1`, `car.abandonado`.
- Referências reais do [ADR-20](../../decisoes/adr-20-silhuetas-classicas.md): `car.fusca` (Besouro, anos 60, frente abaulada, fastback, teto em arco 100 %, para-lamas separados), `car.mini-classico` (Mini 1959, aro 10), `car.peugeot-205`, `car.opala` (cupê anos 60), `car.gol-bolinha` (Gol G2), `car.ka-classico` (Ka 1997, arco 70 %), `car.peugeot-206`, `car.mini-moderno` (Mini 2001, teto em duas cores), `car.skyline-r34` (cupê JDM). `car.popular-classico` passou a se chamar "Popular quadrado (Uno Mille)" e `car.hot-hatch` "Hot hatch (GR Yaris)" (1,81 × 1,46 m, entre-eixos 2,56 m, arco 45 %).

**Lacunas conhecidas das referências reais.** A comparação medida com blueprint e ficha de fábrica fica em [docs/research/referencias](../../research/referencias/README.md) (Fusca feito em 13/12/2026: 14 defeitos, 5 só de preset). Na frente, o teto do Fusca é meia elipse transversal (cabine maçã, v17: a menos de 0,08 da largura do blueprint; falta alargar a base da estufa perto da cintura); no perfil lateral ele é uma cúpula (v17, 13/12/2026: ápice a 55 %, rampa parabólica, a menos de 37 mm do blueprint entre 35 % e 90 %), mas a cauda ainda termina 139 mm alta e o vidro traseiro é retangular (o do Fusca real é oval); os para-lamas separados não afinam nas pontas; o Ka não tem o farol oval (usa `swept`); Kombi e vans ficam para a Onda 7 (topologia de cabine avançada). Mini clássico e moderno, Ka e 206 ficam fora das bandas modernas de proporção e são exceções declaradas em `tests/proportions.test.ts`; o Fusca e o 205 entraram na banda com as medidas de fábrica (13/12/2026). A carroceria pontão tem limite próprio no encontro da coroa do teto (1,5° desde a largura de fábrica do Fusca; era 1,35°, `tests/crown-profile.test.ts`). O pilar pintado da tampa do hatch subiu de 2,2° para 2,9°, porque a lanterna larga do 205 e do Gol estreita a abertura sob a mesma coroa de 2 cm. O capô do Fusca tem exceção de 0,5° na normal da ponta (`tests/seam-shading.test.ts`) até o bico ser refeito. e a frente abaulada tem piso de 45 % para a borda do capô (`tests/design-and-migration.test.ts`); veja a [ADR-20](../../decisoes/adr-20-silhuetas-classicas.md). A frente abaulada recusa a barra de luz.

**Rodas recalibradas (v16, 12/12/2026).** O validador de proporções (`CAR_PROPORTION_HEIGHT_TIRE`, altura do teto ÷ diâmetro do pneu, banda ±0,05) apontava cinco presets com pneu fora da silhueta. Diâmetro = aro × 25,4 + 2 × largura × perfil; o corpo não mudou.

| Preset | Pneu antes → depois | Ø (mm) | Altura/pneu | Banda |
| --- | --- | --- | --- | --- |
| `car.tuner-rx7` | 17" 225/40 → 19" 255/40 | 611,8 → 686,6 | 2,256 → 2,010 | coupé 1,9–2,1 |
| `car.conversivel-roadster` | 17" 225/40 → 19" 245/40 | 611,8 → 678,6 | 2,256 → 2,034 | coupé 1,9–2,1 |
| `car.cupe-classico` | 14" 185/70 → 15" 205/75 | 614,6 → 688,5 | 2,245 → 2,004 | coupé 1,9–2,1 |
| `car.eletrico-urbano` | 17" 205/55 → 16" 185/55 | 657,3 → 609,9 | 2,358 → 2,541 | hatch urbano 2,5–2,6 |
| `car.aventureiro` | 15" 205/70 → 15" 175/70 | 668,0 → 626,0 | 2,395 → 2,556 | hatch urbano 2,5–2,6 |

`car.retro-ps1` (13" 155/70, Ø 547,2 mm, 2,668) é a única exceção declarada em `tests/proportions.test.ts`: aro pequeno e carroceria alta são a estética PS1 do preset.

Depois da comparação com fotos (ADR-20), o `car.tuner-rx7` virou fastback com 1,25 m de altura e voltou a 17" 235/40: com 19" a roda passava do arco (`CAR_WHEEL_TOO_TALL`). O aro do carro vai de 10" a 20" (Mini Mk1).

### Motorização dos presets

Na Fase 4a (13/12/2026), os 29 presets receberam `powertrain.type`, `enginePosition`, `drivenAxles`, `outputClass` e `gearingProfile` coerentes com o carro real que cada um representa (`src/model/presets.ts`, verificado em `tests/preset-powertrain.test.ts`). Nenhum preset mudou de `treadPattern` nem recebeu `hybrid` (que adicionaria tomada de recarga à malha), preservando `tests/golden/car-geometry.json` idêntico. `car.skyline-r34` usa `performance` (180 kW / 340 N·m na época, dentro de ±15 % do RB26DETT real de 206 kW / 392 N·m; desde 16/12/2026 a linha está em 206 / 392, em recalibração — ver a [ficha do powertrain](../modules/powertrain.md)) em vez de `high-performance` (330 kW / 540 N·m). Na v7 (ADR-22, mesmo dia), os presets receberam também `powertrain.engineLayout` — o arranjo verdadeiro do motor de cada carro real (Fusca boxer-4, RX-7 rotativo, GR Yaris i3, clássicos americanos V8 cruzado; os demais, `i4` pelo padrão). A tabela preset a preset com a fonte de cada escolha está na ficha do [powertrain](../modules/powertrain.md#arranjo-do-motor-e-som-v7-adr-22); o arranjo efetivo dos 29 é pinado em `tests/engine-layouts.test.ts`. Nenhum arranjo vira malha nesta versão: a chave alimenta o som sintetizado (ADR-22) e está desenhada para o motor 3D futuro.

| Preset | Escolhas (`type / engine / drive / output / gearing`) | Carro real | Por quê |
| --- | --- | --- | --- |
| `car.base` | `combustion / front / front / standard / medium` | Hatch de passeio neutro | Referência padrão do estúdio (FF 1.6–2.0 de uso geral) |
| `car.evo-sedan` | `combustion / front / all / performance / short` | Mitsubishi Lancer Evolution X | 2.0 turbo transversal na frente, tração integral S-AWC e câmbio curto |
| `car.popular-classico` | `combustion / front / front / economy / short` | Fiat Uno Mille | 1.0 aspirado dianteiro transversal, tração dianteira e câmbio curto |
| `car.fusca` | `combustion / rear / rear / economy / short` | VW Fusca 1300/1500 | Motor boxer traseiro atrás do eixo, tração traseira e 4 marchas curtas |
| `car.mini-classico` | `combustion / front / front / economy / short` | Mini Mk1 (1959) | 848 cc transversal dianteiro, tração dianteira e relações curtas |
| `car.peugeot-205` | `combustion / front / front / economy / short` | Peugeot 205 1.1/1.4 | Hatch compacto econômico FF dos anos 80 com câmbio curto |
| `car.opala` | `combustion / front / rear / standard / medium` | Chevrolet Opala cupê | Motor dianteiro longitudinal, tração traseira e potência intermediária |
| `car.gol-bolinha` | `combustion / front / front / economy / short` | VW Gol G2 1.0/1.6 | Popular FF dos anos 90, motor dianteiro econômico e caixa curta |
| `car.ka-classico` | `combustion / front / front / economy / medium` | Ford Ka 1.0 (1997) | Endura 1.0 dianteiro FF com escalonamento médio urbano |
| `car.peugeot-206` | `combustion / front / front / standard / medium` | Peugeot 206 1.6 | Hatch 5 portas 1.6 FF de faixa intermediária |
| `car.mini-moderno` | `combustion / front / front / economy / medium` | MINI Cooper R50 (2001) | Compacto retrô 1.6 aspirado FF com câmbio médio |
| `car.compacto-moderno` | `combustion / front / front / standard / medium` | VW Golf Mk7/Mk8 1.4/1.5 TSI | Hatch médio moderno FF de potência intermediária |
| `car.hot-hatch` | `combustion / front / all / performance / short` | Toyota GR Yaris | 1.6 turbo dianteiro, tração integral GR-FOUR e 6 marchas curtas |
| `car.tuner-rx7` | `combustion / front-mid / rear / performance / medium` | Mazda RX-7 FD | Rotativo recuado atrás do eixo dianteiro (FMR 50/50), tração traseira |
| `car.skyline-r34` | `combustion / front-mid / all / performance / medium` | Nissan Skyline GT-R (BNR34) | RB26DETT 206 kW/392 N·m recuado, tração integral ATTESA E-TS |
| `car.conversivel-roadster` | `combustion / front-mid / rear / performance / medium` | Roadster esportivo FMR | Motor dianteiro-recuado, tração traseira e acerto esportivo equilibrado |
| `car.eletrico-urbano` | `electric / front / front / standard / medium` | Hatch elétrico urbano (BYD Dolphin) | Tração dianteira elétrica de 150 kW / 310 N·m (âncora Dolphin Plus) |
| `car.aventureiro` | `combustion / front / front / standard / short` | Hatch elevado 1.6 | Tração dianteira com motor intermediário e marchas curtas para pneus mistos |
| `car.sedan-familiar` | `combustion / front / front / standard / medium` | Sedã médio (Civic/Corolla) | Tração dianteira, 2.0 aspirado/1.5T intermediário e câmbio médio |
| `car.cupe-classico` | `combustion / front / rear / standard / long` | Cupê clássico anos 80 | Motor dianteiro longitudinal, tração traseira e relação longa de estrada |
| `car.perua` | `combustion / front / rear / standard / long` | Perua grande anos 90 (3+3) | Motor dianteiro, tração traseira e relação longa rodoviária |
| `car.suv-urbano` | `combustion / front / front / standard / medium` | SUV urbano (T-Cross 200 TSI) | Motor 1.0/1.3 turbo dianteiro (âncora T-Cross 94 kW), FF, câmbio médio |
| `car.picape-cabine-dupla` | `combustion / front / all / work / medium` | Picape média 4×4 (Toyota Hilux) | Motor diesel dianteiro de alto torque (`work`), tração integral |
| `car.picape-trabalho` | `combustion / front / front / work / medium` | Picape compacta (Fiat Strada) | Cabine simples FF voltada a trabalho e carga |
| `car.envelopado` | `combustion / front / front / performance / short` | Hatch esportivo FF (Golf GTI) | Motor esportivo dianteiro, tração dianteira e relações curtas |
| `car.formula-1` | `combustion / mid / rear / high-performance / short` | Monoposto de Fórmula 1 | Motor central-traseiro atrás do piloto, tração traseira e alta potência |
| `car.pioneiro-1900` | `combustion / front / rear / economy / short` | Automóvel pioneiro (~1900) | Motor dianteiro, eixo traseiro motriz e baixa potência com relação curta |
| `car.retro-ps1` | `combustion / front / front / economy / short` | Popular 90s facetado | Compacto urbano simples, FF econômico e marchas curtas |
| `car.abandonado` | `combustion / front / front / economy / short` | Popular 80s desgastado | Hatch antigo FF econômico de relações curtas |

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

Canais de luz: `low-beam`, `high-beam`, `tail`, `brake`, `reverse`, `indicator-left`, `indicator-right` e, com neblina, `fog`. Clipes padrão: `doors_open`, `hood_open`, `rear_open`, `sunroof_open`, `wheels_spin`, `steer_sweep`, `lights_low`, `lights_high`, `lights_brake`, `lights_reverse`, `lights_fog`, `indicator_left`, `indicator_right`, `hazard` e `drive` (manobra de 16 s: zigue-zague, reta, drift em meia-volta e retorno ao ponto de partida, com as rodas dianteiras esterçadas). `showcase` (portas e rodas, 3,6 s). Qualquer clipe toca por `pose.set { clip, paused, loops }`; o botão ▶ lista só `drive` e `showcase` ([ADR-17](../../decisoes/adr-17-movimento-raiz.md)).

Sockets: eixos (wheel-set), lâmpadas (lights), aberturas de vidro com `attachGroup` do painel (glazing), escapamento/recarga/combustível/cofre (powertrain), bancos (seating).

## 7. Materiais

Pintura em três zonas (`lower`, `upper`, `detail`) com o acabamento e o envelopamento da base; vidros sem fundo escuro (o interior aparece); interior em plástico escuro e bancos em tecido, couro ou vinil. Mapas baked na CPU: cor, normal e metallicRoughness, iguais no viewport e no GLB ([materiais](../../materials/README.md)).

## 8. LODs e orçamento

| LOD | Orçamento (`CAR_TRIANGLE_BUDGET`) |
| --- | --- |
| 0 | 80 000 |
| 1 | 20 000 |
| 2 | 11 000 |

O orçamento subiu de 36 000 / 18 000 / 9 000 para 40 000 / 20 000 / 10 000 quando os cantos da planta e a coroa do teto ganharam estações próprias (ADR-08, emenda 4): o `car.tuner-rx7` passou de 35 895 para 36 207 triângulos no LOD 0 e a barra de luz dianteira soma mais ≈ 350. Prioridade: superfície sem facetas; a contagem de polígonos não é mais a restrição. Os LODs 1 e 2 seguem mais leves que o LOD 0 em todos os presets (`tests/car.test.ts`).

**Colmeia da grade (15/12/2026, v23):** os furos hexagonais somam ~2900 triângulos. No LOD 1 o `car.evo-sedan` passaria a 20 087 (orçamento 20 000), então a colmeia vazada fica só no LOD 0.

**Regra (11/12/2026, pedido do mantenedor):** o orçamento do LOD 0 é o dobro do anterior, 80 000 triângulos; LOD 1 e 2 seguem em 20 000 e 10 000. O LOD 0 é o de estúdio e prioriza superfície e detalhe; quem precisa de malha leve escolhe LOD 1 ou 2. O motivo imediato: a capa do teto bicolor ganhou estações a cada 4 cm (o greenhouse furava a capa em até 3 mm) e um preset passou de 40 000 (40 445).

A coroa do capô e do teto (ADR-08, emenda 5) soma de 2 550 a 4 560 triângulos no LOD 0 (+250…+540 no LOD 1, ±20 no LOD 2): o `car.tuner-rx7` foi de 36 207 para 39 553 (histórico: na época o LOD 0 era 40 000; o orçamento atual é 80 000). O que mais cresce: `hood.skin` e `hood.inner` (+700 cada no `car.base`), `body.greenhouse` e `interior.headliner` (+430 cada), `body.lower` (+280), `hatch.inner` (+220), `body.front-face` (+140, o contorno plano ganha os pontos colineares do topo).

**Rodas da v16 (12/12/2026):** nenhum orçamento subiu. Triângulos LOD 0 / 1 / 2 antes → depois da recalibração: `car.tuner-rx7` 47 473 / 18 491 / 8 813 → 47 357 / 18 521 / 8 837; `car.conversivel-roadster` 50 876 / 16 416 / 7 955 → 50 810 / 16 370 / 7 937; `car.cupe-classico` 49 645 / 17 172 / 7 344 → 49 731 / 17 216 / 7 291; `car.eletrico-urbano` 44 104 / 16 121 / 8 179 → 43 976 / 16 099 / 8 179; `car.aventureiro` 46 058 / 18 249 / 8 520 → 46 655 / 18 327 / 8 546. O maior uso (menor folga) é o do LOD 1 do `car.tuner-rx7` (18 521 de 20 000, 92,6 %) e o do LOD 2 (8 837 de 10 000, 88,4 %); o maior LOD 0 é o do `car.conversivel-roadster` (50 810 de 80 000).

**Silhuetas clássicas (13/12/2026, ADR-20):** o LOD 2 subiu de 10 000 para 11 000 triângulos. O `car.fusca` passou o limite por 3 triângulos (10 003): os para-lamas separados e os estribos somam peças que um corpo integrado não tem. Triângulos LOD 0 / 1 / 2 do Fusca: 51 491 / 19 395 / 10 003; com a tampa em domo, 50 857 / 19 375 / 9 961; com as medidas de fábrica (13/12/2026, carro 15 cm mais curto), 50 162 / 18 707 / 9 443; com o teto em cúpula (v17), 50 369 / 18 720 / 9 468; com a cabine maçã (v17), 51 129 / 19 013 / 9 640. O LOD 1 do Fusca era o de menor folga (19 375 de 20 000, 97 %; agora 95 %; os outros presets não foram remedidos), e o maior LOD 0 é o do `car.evo-sedan` (55 169 de 80 000).

## 9. Critérios de aceite

- [x] Todos os presets × 3 LODs sem diagnóstico de erro e dentro do orçamento.
- [x] 200 receitas totalmente aleatórias × 3 LODs e 40 com comprimento travado sem erro de geometria.
- [x] 5 carrocerias × 2 contagens de porta: pivôs de porta com vidro, capô, abertura traseira certa, clipes e canais de luz.
- [x] Hierarquia de pivôs no GLB: posição mundial de cada peça = transform da peça; pneu sob o pivô de giro, que fica sob o de esterço.
- [x] Pose (`pose.set`) não altera receita nem histórico e descarta pivôs que deixam de existir.
- [x] Verificação visual WebGL (Chrome + SwiftShader): carrocerias fechadas e abertas sem vãos no cofre ou no porta-malas, conversível, F1, RX-7 pop-up e pioneiro 1900.
- [x] v0.4: proporções do dossiê testadas em `tests/design-and-migration.test.ts` (cowl, borda do capô, nariz em planta e em perfil) e capturas antes/depois de hatch, sedã, SUV e cabine.
- [x] Altura/pneu dentro da banda do segmento em todos os presets, exceto `car.retro-ps1` (exceção declarada em `tests/proportions.test.ts`): rodas de cinco presets recalibradas na v16 e conferidas em WebGL (12/12/2026).
- [x] Do banco do motorista, abaixo da linha de cintura, nenhum preset mostra roda nem fundo (`tests/fitment.test.ts`, "footwell seen from the driver seat").
- [x] Vidro traseiro com pelo menos metade da altura da cabine acima do painel vertical, em todos os presets com vidro traseiro (`tests/fitment.test.ts`).
- [ ] Janelas laterais fixas (quarter) ainda ficam sobre pintura, sem furo.
- [ ] Revisão estética do mantenedor.

## 10. Testes

`tests/car.test.ts`, `tests/seam-shading.test.ts` (sombreamento e emendas da carroceria), `tests/crown-profile.test.ts` (coroa do capô e do teto: dobra, flecha, encontro com o ombro e vidros sem fresta), `tests/crease-profile.test.ts` (vinco, profundidade da linha de caráter e fresta do pilar B), `tests/determinism.test.ts`, `tests/schema-and-validation.test.ts`, `tests/export-and-materials.test.ts`, `tests/commands.test.ts` (inclui pose e acoplamentos), `tests/roof-types.test.ts` (tetos abertos e cockpit, §4.6).

## 11. Planejamento Futuro: Edição de Interiores e Editor de Vinil em Camadas

### 11.1 Edição Profunda de Interiores (`cockpit` v1 & `seating` v2)
- **Subdivisão de componentes internos:** separação de `interior.dashboard` em cluster de instrumentos por época, multimídia central, difusores de ar com aletas, console central com alavanca de câmbio (`manual-shifter`, `automatic-selector`, `classic-column`), freio de mão, pedaleira, retrovisor interno e forros de porta com puxadores e grades de alto-falante.
- **Parâmetros planejados:** estilo do volante (`stock`, `sport-flat`, `vintage-wood`, `formula-yoke`), acabamento de apliques internos (`aluminum`, `carbon`, `piano-black`, `walnut`), gaiola de proteção (`roll-cage`) e câmera dedicada de cockpit.

### 11.2 Editor de Vinil e Decalques SVG/PNG em Camadas (Referência: Need for Speed & Forza Horizon 4/5)
- **Modelo de dados determinístico:** lista ordenada de camadas de vinil na receita (`vinylLayers`), cada uma com:
  - `source`: primitiva procedural (`stripe`, `number-plate`, `flame`, `tribal`, `sponsor-badge`, `shape`) ou ativo vetorial/raster (`svg`, `png` serializado por hash/dataURI validado na borda).
  - `zone`: superfície de projeção (`top`, `left`, `right`, `front`, `rear`, `hood`, `roof`).
  - `transform`: posição `(u, v)`, escala `(sx, sy)`, rotação `(angleDeg)`, espelhamento automático para o lado oposto (`mirrorToOppositeSide: boolean`).
  - `appearance`: cor tint, opacidade, modo de mesclagem e override opcional de `roughness`/`metalness` (permitindo adesivos foscos sobre pintura brilhante ou vinil cromado sobre pintura fosca).
- **Pipeline de renderização e exportação (ADR-02):** composição das camadas na CPU diretamente sobre o atlas de textura da carroceria (`512×512` ou `1024×1024`) antes do bake PNG, garantindo fidelidade idêntica entre o viewport Three.js e o arquivo `.glb` exportado.

### 11.3 Física por carro (ADR-21; Fases 1–6 implementadas)

Plano: [PHYSICS_PLAN](../../PHYSICS_PLAN.md) · Decisão: [ADR-21](../../decisoes/adr-21-fisica-por-carro.md) (caminho A confirmado em 12/12/2026).

- **Módulos novos na composição:** [`chassis`](../modules/chassis.md) e `powertrain` v5 (`enginePosition`, `drivenAxles`) **entraram na Fase 1 (`generatorVersion` 17)**; [`suspension`](../modules/suspension.md) v1 **entrou na Fase 2 (`generatorVersion` 18)**; `powertrain` v6 (`outputClass`, `gearingProfile`) **entrou na Fase 3 (`generatorVersion` 19)**; **Fase 4a (`generatorVersion` 20, 13/12/2026)** recalibrou as tabelas com fontes primárias, fechou a inércia de guinada (`Iz`), ligou o estimador de Cd v1, definiu a motorização dos 29 presets e adicionou `metadata.physics`; `powertrain` v7 (`engineLayout` + som do motor, **ADR-22**) **entrou na v21 (13/12/2026)**.
- **Overrides (Fases 1 a 4a):** `powertrain.enginePosition` aceita as 4 posições na escolha manual (`car.fusca` em `rear`, `car.formula-1` em `mid`) e restringe só os pesos do sorteio (`randomWeightsWhen: front 4, front-mid 1, mid 0, rear 0`); `chassis.structure = skateboard` disponível só com motorização elétrica (`choiceOverrides`); `suspension.frontType` exclui `torsion-beam` (`allowedChoices`); `suspension.travelClass` usa `randomWeightsWhen` por `car.bodyStyle` (SUV → `suv`, picape → `pickup`, demais → `hatch-sedan` 3 : `sport` 1); `powertrain.outputClass` usa `randomWeightsWhen` por `car.bodyStyle` (picape: `work` 4, `standard` 2, `performance` 0,5, `high-performance` 0,2, `economy` 0; SUV: `standard` 3, `work` 1,5, `performance` 1, `economy` 0,5, `high-performance` 0,3; demais: `standard` 4, `economy` 3, `performance` 1, `high-performance` 0,2, `work` 0,2). O bloco visual do cofre (`EngineBaySocket`) segue só na frente (`shortcut:` registrado na ficha do powertrain).
- **Normalização (Fase 1):** `normalizeCarParameters` guarda `powertrain.enginePosition = front` enquanto a motorização é elétrica (o controle fica oculto) e troca `skateboard` por `unibody` ao sair do elétrico. Assim trocar a motorização nunca esbarra numa regra que o jogador não vê.
- **Entradas que a família passa à derivação:** vão livre (`car.groundClearanceMeters`), vão visual do arco (`car.archClearanceMm`), eixos (`AxleSocket` com `CAR_MAX_STEER_DEGREES = 35`), bitolas reais com deslocamento do ET e dimensões. A suspensão não tem chave própria de altura de rodagem.
- **Curso visual × físico e aviso `CAR_SUSPENSION_ARCH_CLASH` (Fase 2):** `visualJounceMillimeters` limita o curso na tela a `vão + 10 − 5 mm` enquanto `jounceTravelMillimeters`/`reboundTravelMillimeters` mantêm o curso físico da classe; o aviso dispara se `car.archClearanceMm` fica abaixo do mínimo do vão de projeto da classe (`sport` 20, `hatch-sedan` 30, `suv` 40, `pickup` 40 mm). Nenhum preset dispara.
- **Dinamômetro e entradas (Fases 3 e 4a):** `deriveCarDrivetrain(parameters)` (`src/model/families/ground/car/drivetrain.ts`) junta motor, marchas, pneu do eixo motriz, eficiência, massa e o `CdA` estimado pelo estimador de Cd v1 (`deriveCarDragEstimate`, ou `CAR_FALLBACK_DRAG_AREA_SQUARE_METERS = 0,67 m²` quando o carro é recusado) e devolve as entradas prontas para `runDynoPull` e `simulateStraightLineRun` (`src/model/physics/dyno.ts`); devolve `null` quando o layout motriz é indisponível. O pneu motriz é o traseiro com `drivenAxles = rear` e o dianteiro nos demais casos (em `all`, o dianteiro dá o μ e o raio).
- **Efeito do bump 19 → 20:** `CAR_GENERATOR_VERSION` entra nas sub-seeds, então toda semente re-sorteia os `car.*`: `tests/golden/car-geometry.json` **não** mudou, e `tests/golden/materials.json` foi atualizado pela semente das texturas. Receitas v19 migram para v20 sem chaves novas (`relatedPaths: []` em `RECIPE_MIGRATED`).
- **Frear e virar ([ADR-24](../../decisoes/adr-24-freia-e-vira.md), 14/12/2026):** no modo Dirigir, freando e virando, o carro gira para dentro da curva, e a desaceleração fica abaixo do μ do pneu nos três tipos de tração. Não muda parâmetro, receita nem `generatorVersion`; só o passo dinâmico (`src/model/play/`).
- **Drift com a tração ([ADR-28](../../decisoes/adr-28-drift-tracao.md), 14/12/2026):** depois do freio de mão, com a tecla e o acelerador, o carro segura o drift sem balançar para o lado oposto, e a tração decide quanto o acelerador alimenta a deriva (traseira toda, integral pela parte da traseira, dianteira nada). Não muda parâmetro, receita nem `generatorVersion`; só o passo dinâmico (`src/model/play/`).
- **Suspensão visível ([ADR-29](../../decisoes/adr-29-suspensao-visivel.md), 15/12/2026):** no Dirigir, a carroceria rola e arfa nas molas do próprio carro (`src/model/play/body-attitude.ts`), limitada pelo curso visível. O resumo de física por eixo passa a levar `visualJounceMillimeters` (`physics-summary.ts`). Não muda parâmetro, receita nem `generatorVersion`. A HUD mostra rolagem, arfagem e o curso usado por roda (15/12/2026).
- **Estilos de direção ([ADR-30](../../decisoes/adr-30-modos-de-direcao.md), 15/12/2026):** Arcade (padrão; o drift é um estado do jogo) e Sim-cade (o drift do ADR-28), escolhidos no menu de pausa. Não muda parâmetro, receita nem `generatorVersion`.
- **Massa girante ([ADR-31](../../decisoes/adr-31-massa-girante.md), 15/12/2026):** o carro padrão faz o 0–100 em 8,12 s (antes 7,20 s). Não muda parâmetro nem `generatorVersion`; muda o resultado do dinamômetro.

### Aerodinâmica

Estimador de Cd v1 (especificação em [dossiê de pesquisa D.2](../../research/dossie-pesquisa.md#d2-estimador-v1); cálculo puro sem família em `src/model/physics/aero.ts` e mapeamento de `ground.car` em `src/model/families/ground/car/aero.ts`):

- **Fórmula:** `Cd = arredondar2(base + Σ deltas)` com incerteza fixa `±0,02` (`DRAG_COEFFICIENT_UNCERTAINTY`), área frontal `A = 0,85 × largura × altura` (`FRONTAL_AREA_FACTOR`, `shortcut:` projetar a malha quando houver mais carros conferidos) e `CdA = Cd_arredondado × A`. Nunca expõe 3 casas no Cd.
- **Bases:** DrivAerNet++ (`dossie`): `fastback` 0,236 (`sedan` sem traseira `upright`), `notchback` 0,234 (`sedan` `upright`), `estateback` 0,280 (`hatch`); âncora real (`dossie`): `pickup` 0,394 (Hilux VIII); faixas de projeto (`design-range`): `wagon` 0,29, `suv` 0,32, `suv-boxy` 0,52 (`suv` com `noseShape: boxy` e `rearShape: upright`). Carros fora do escopo (`roofType: open-cockpit`, `noseShape: aero-formula` ou `vintage-brass`) retornam `null`, disparam o aviso `CAR_CD_OUT_OF_SCOPE` e usam `CAR_FALLBACK_DRAG_AREA_SQUARE_METERS = 0,67 m²`. Cd estimado > `0,45` dispara o aviso `CAR_CD_HIGH`.
- **Regra de referência e decisões locais (D.2):** correções de assoalho detalhado (`+0,032 × u`), rodas lisas/fechadas (`steel-plain`/`steel-hubcap` −0,005; `aero-turbofan` −0,010), ausência de espelhos (−0,008) e grade fechada (−0,005) aplicam-se **apenas** às bases lisas DrivAerNet++. Nas demais (e para teto aberto `convertible-open`/`targa` +0,040, teto solar +0,002/+0,003, rack +0,005, spoiler, época, frente quadrada e cladding +0,010, além da curva IATS 2013 de difusor e rampa traseira), valem em todas, com **decisões locais registradas**:
  - `car.era = sixties` usa os mesmos parâmetros de `eighties` (`u = 0,9`, delta `+0,030`), pois o D.2 começa nos anos 80 (`shortcut:` em `aero.ts`);
  - `car.spoiler = ducktail` usa o delta de `roof-lip` (`+0,002`); `convertible-soft` (capota fechada) tem delta `0`;
  - `boxy-nose` (`+0,015`) é omitido em `suv-boxy` e também em `pickup` (decisão local: a base Hilux VIII já possui frente quadrada, evitando dupla cobrança; na picape cabine dupla daria 0,42 em vez de 0,40).
- **Lacunas registradas (parâmetros ausentes no carro em relação ao D.2):** o carro não possui para-lama pontão no D.2 (por isso `car.fusca` recebe o Cd de fastback liso `0,28`), nem pacote aerodinâmico avançado de EV (maçanetas embutidas/venezianas ativas além da grade fechada, previsto para v2 no D.2), nem sustentação (`Cl` fora do escopo).
- **Procedência:** bases DrivAerNet++ e Hilux são `dossie`; bases `wagon`/`suv`/`suv-boxy` e todas as contribuições são `design-range`; o resultado agregado (`aero.*` em `metadata.physics`) é `derived`. Exemplo do Golf (`car.compacto-moderno`): `0,280 + 0,032×0,35 = 0,2912 → 0,29 ± 0,02`.

### Resumo de física

`deriveCarPhysicsSummary` (`src/model/families/ground/car/physics-summary.ts`) reúne massa, centro de massa, distribuição dianteira, entre-eixos, bitolas, inércia de guinada, eixos motrizes, pneu, motor, marchas, aero (quando no escopo) e suspensão por eixo em `metadata.physics` (`VehiclePhysicsSummary`, `version: 1` em `src/model/assets/contract.ts`).

- **Referencial e escala:** descreve sempre o veículo em **escala 1** e **sem motorista**, independente de `base.scaleMultiplier` (`shortcut:` registrado em `contract.ts`); `centerOfMassMeters` acompanha `base.pivotMode` e `base.forwardAxis` no `finalize` (`src/generators/shared/assembly.ts`), sem que `assembly.ts` conheça a família.
- **Ausência, exportação e superfícies (Fases 4b e 5, 13/12/2026):** quando o layout motriz é indisponível (ou em famílias sem física), `metadata.physics` fica omitido; `aero` fica ausente quando o estimador recusa o carro. Cada campo é rotulado por caminho com pontos em `provenance` (`dossie`, `design-range` ou `derived`). Na **Fase 4b**, `stepDrive` (`src/model/play/drive-physics.ts`) passou a consumir `metadata.physics` com dinâmica real mantendo o modelo arcade bit a bit para ativos sem física. Na **Fase 5**, o resumo passou a sair em `extras.vehiclecraft.physics` no nó raiz do GLB, nos comandos `physics.describe` e `physics.dyno`, nas faixas recomendadas por estilo em `family.describe` (`recommendedRangesFor`), na aba **Chassi** (`group: 'chassis'`), na **Ficha técnica** e na **Sala de dinamômetro 3D**.
