# Pesquisa — `ground.motorcycle`

[Índice](README.md) · [Ficha (esqueleto)](../../vehicles/families/ground.motorcycle.md)

Estado: **pesquisa**. Razões marcadas **(calc.)** são cálculo sobre dados publicados.

## 1. Taxonomia

Fonte principal: [Wikipedia — Types of motorcycles](https://en.wikipedia.org/wiki/Types_of_motorcycles).

| Tipo | Traços de desenho |
| --- | --- |
| Standard / naked | posição ereta, motor e tanque expostos, sem carenagem |
| Cruiser | motor V-twin grande, pés à frente, mãos altas; variantes chopper (garfo muito inclinado, tanque pequeno, guidão alto) e bobber (para-lama traseiro encurtado) |
| Sport | motor de alto desempenho (em geral quatro cilindros em linha), carenagem completa, pedaleiras recuadas e altas; variantes streetfighter (sem carenagem) e café racer |
| Touring | motor grande, carenagem, tanque grande, malas; 390–410 kg molhada (590–640 kg carregada) |
| Sport touring | posição menos extrema; 250–330 kg molhada |
| Off-road | leve, suspensão de longo curso, pneus travados; motocross 50–500 cc, enduro (com farol e placa), rally 450–750 cc, trial (sem banco, 125–300 cc) |
| Dual-purpose / adventure | homologada para rua, banco alto, longo curso; leve 110–140 kg, média 140–180, pesada > 180 ([Wikipedia](https://en.wikipedia.org/wiki/Adventure_motorcycle)); supermoto = base de cross com aro menor |
| Scooter | câmbio CVT, quadro aberto com plataforma plana; padrão 50–150 cc com aro 12–15", maxi 200–250 cc até 16", mega > 400 cc |
| Underbone | passa-perna pequeno; aro maior que scooter; pedaleiras e câmbio semi-automático |
| Moped | até ≈ 50 cc, pedais |
| Três rodas / carenada | Yamaha Niken, Piaggio MP3 (inclinam); carenagem fechada com pés à frente |

## 2. Medidas e geometria de referência

| Moto | Tipo | Medidas | Fonte |
| --- | --- | --- | --- |
| Honda Super Cub C100 (1958) | underbone, passa-perna | C 1780 · L 570 · A 610 · entre-eixos 1180 · banco 760 mm · 65 kg seca · aro 2,25 × 17" de raios · quadro de aço estampado | [Wikipedia](https://en.wikipedia.org/wiki/Honda_Super_Cub) |
| Yamaha YZF-R1 (2015+) | sport | C 2055 · L 690 · A ≈ 1166 · entre-eixos 1400 · banco 860 mm · 179 kg seca / 203 molhada · 120/70ZR17 e 190/55ZR17 · Deltabox de alumínio · ângulo de coluna 24,0° · trail 100 mm | [Wikipedia](https://en.wikipedia.org/wiki/Yamaha_YZF-R1) |
| Yamaha MT-07 | standard/naked | C 2085 · L 745 · entre-eixos 1400 · banco 805 mm · 179–181 kg molhada · quadro tubular tipo backbone · 24° / 90 mm · tanque 14 L | [Wikipedia](https://en.wikipedia.org/wiki/Yamaha_MT-07) |
| Harley-Davidson Sportster (Nightster, XR1200, Custom) | cruiser | Nightster: banco 640 mm, 256 kg molhada; XR1200: 260 kg, 120/70-18 e 180/55-17; 1200 Custom: aros de 21" (raios) e 16" (disco) | [Wikipedia](https://en.wikipedia.org/wiki/Harley-Davidson_Sportster) |
| Vespa | scooter monocoque | aro 8" (original) e 12" (posterior); aço estampado monocoque; passa-perna; motor ao lado da roda traseira, sem corrente | [Wikipedia](https://en.wikipedia.org/wiki/Vespa) |

Geometria (cálculo e dados): entre-eixos ÷ comprimento: Cub 0,66 (calc.), R1 0,68 (calc.), MT-07 0,67 (calc.). Ângulo de coluna de direção ("rake"): R1 24°, MT-07 24°, Moto Guzzi Breva 25,5°, Nevada 27,5° ([Wikipedia — geometria](https://en.wikipedia.org/wiki/Bicycle_and_motorcycle_geometry)); limite legal de um estado dos EUA: 20–45° de ângulo e 2–14 pol (5–36 cm) de trail. Choppers têm "ângulo muito grande" sem número na fonte. **A verificar**: números de cruiser e chopper.

## 3. Técnica e estrutura

Quadros ([Wikipedia — Motorcycle frame](https://en.wikipedia.org/wiki/Motorcycle_frame)):

| Quadro | Resumo | Exemplos |
| --- | --- | --- |
| Backbone/spine | motor pendurado em uma coluna | Honda CB92, Hornet |
| Berço simples | motor em um berço sob uma coluna | Honda CG125 |
| Berço duplo (duplex) | dois berços | Norton Featherbed |
| Diamante | motor é parte estrutural | Harley-Davidson Model W |
| Perimetral/twin-spar | duas vigas ligam a coluna de direção à balança pelo caminho mais curto | CBR1000RR, R1, Panigale V4 |
| Treliça | tubos triangulados | Ducati, Suzuki SV650, KTM Super Duke |
| Estampado | semi-monocoque de chapa | Super Cub, Ariel Arrow |
| Monocoque | a casca carrega as cargas | Ducati 1199, Kawasaki ZX-14 |
| Underbone | não coberto pela fonte | — |

Materiais: aço tubular (Norton, Ducati, CB750), alumínio soldado (VFR750, R1), fibra de carbono (Panigale V4 Superleggera: quadro, rodas, balança), magnésio, titânio. Balança: duas hastes ou **monobraço** (**H**; a fonte consultada não descreve). Garfo: telescópico convencional ou invertido (43 mm no Sportster Roadster); monoamortecedor traseiro (**H**).

Rodas e pneus: códigos de moto (ex.: 120/70ZR17) diferem do código ISO de carro usado em `wheel-set`; scooters usam 8–16".

## 4. Escolas e épocas

Escolas (nomes a confirmar com fonte): **japonesa** (sport inline-four, scooters cub), **italiana** (treliça Ducati, scooter Vespa), **americana** (cruiser V-twin Harley), **britânica clássica** (Norton duplex). Épocas por vocabulário: anos 50–60 (Cub, Vespa), anos 70 (CB750), anos 80–90 (carenagem completa), 2000+ (perimetral/alumínio, treliça), 2015+ (eletrônica). **A verificar** com fonte própria para cada escola e época.

## 5. Customização proposta (`motorcycle.*`)

| Chave | Tipo | Valores/limites | Base |
| --- | --- | --- | --- |
| `motorcycle.type` | part | standard, cruiser, sport, touring, adventure, offroad, scooter, underbone, moped | §1 |
| `motorcycle.frameType` | part | backbone, cradle, perimeter, trellis, underbone, monocoque | §3 |
| `motorcycle.wheelbaseMeters` | float | 1,1–1,7 | Cub 1,18; R1 1,40 |
| `motorcycle.rakeDegrees` | float | 20–45 | geometria |
| `motorcycle.trailMm` | float | 50–140 | R1 100, MT-07 90; limite legal 51–356 |
| `motorcycle.seatHeightMm` | float | 640–900 | Nightster 640 · MT-07 805 · R1 860 |
| `motorcycle.frontWheel` / `rearWheel` | part | tamanhos 8–21" (scooter 8/12/16; cruiser 21/16; sport 17/17) | §2 |
| `motorcycle.forkType` | part | telescopic, inverted, leading-link (H) | §3 |
| `motorcycle.swingarm` | part | dual, mono (H) | — |
| `motorcycle.engineLayout` | part | single, parallel-twin, v-twin, inline-4, boxer (H) | — |
| `motorcycle.tankStyle` | part | peanut, standard, large, step-through | Sportster, Cub |
| `motorcycle.fairing` | part | none, half, full, windscreen, beak | §1 |
| `motorcycle.handlebar` | part | clip-on, flat, riser, ape-hanger, drag | §1 |
| `motorcycle.seatType` | part | solo, dual, split, bench | — |
| `motorcycle.exhaust` | part | side, under-seat, upswept, dual, stub | — |
| `motorcycle.luggage` | part | none, panniers, top-case, rack | touring |
| `motorcycle.finish` | herda `base.paintFinish` | — | — |

## 6. Animação

Esterço do guidão (rotação em torno do eixo da coluna; para fixar o ângulo de rake), giro das rodas, **cavalete lateral/central** (rotação), curso da suspensão dianteira e traseira (translação), carenagem/farol rebatível (**H**), luzes (freio, setas, farol). `NamedPivot` `handlebar-steer` já está previsto.

## 7. Regras e diagnósticos propostos

- `MOTO_RAKE_OUT_OF_RANGE` (20–45°); `MOTO_TRAIL_NEGATIVE` (trail ≤ 0 = instável); `MOTO_SEAT_TOO_HIGH` para o tipo; `MOTO_ENGINE_DOES_NOT_FIT_FRAME` (V-twin num quadro underbone); `MOTO_WHEELBASE_TOO_SHORT` para aro e pneu escolhidos.

## 8. Módulos

`wheel-set` precisa de **aro único por eixo, raios, disco e pneu de moto com código próprio** (as medidas são `120/70ZR17`); `lights`, `powertrain` (motor visível, escapamento) e `seating` (**selim**, não banco). Novo motor geométrico de **varredura de tubos** (PropCraft `sweep.ts`) para quadro tubular e escapamento.

## 9. Não verificado

Medidas de cruiser e touring (só dados de peso); tamanho de roda por tipo; números de chopper; dimensões de Vespa GTS/Primavera; CG 125/160 (o modelo mais vendido no Brasil não foi obtido).
