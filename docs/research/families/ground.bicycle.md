# Pesquisa — `ground.bicycle`

[Índice](README.md) · [Ficha (esqueleto)](../../vehicles/families/ground.bicycle.md)

Estado: **pesquisa**. Dados de [Wikipedia — Bicycle frame](https://en.wikipedia.org/wiki/Bicycle_frame), [Bicycle wheel](https://en.wikipedia.org/wiki/Bicycle_wheel), [Mountain bike](https://en.wikipedia.org/wiki/Mountain_bike), [Road bicycle](https://en.wikipedia.org/wiki/Road_bicycle), [BMX bike](https://en.wikipedia.org/wiki/BMX_bike), [Folding bicycle](https://en.wikipedia.org/wiki/Folding_bicycle), [Cargo bike](https://en.wikipedia.org/wiki/Cargo_bike) e [geometria](https://en.wikipedia.org/wiki/Bicycle_and_motorcycle_geometry), mais uma busca sobre geometria de estrada (guias de loja).

## 1. Taxonomia

| Tipo | Traços |
| --- | --- |
| Estrada (race) | guidão curvo ("drop"), pneus estreitos, quadro de alumínio ou carbono, câmbio com desviador; endurance = geometria relaxada, mais alta |
| Gravel / all-road | roda 700c ou 650B, pneus mais largos (ISO 40-584 típico de 650B), cadeia mais longa |
| MTB (cross-country, trail, all-mountain, enduro, downhill, fat) | suspensão rígida/hardtail/full; curso até ≈ 200 mm; pneus 1,9–2,1" (padrão), 2,35–3" (freeride) e ≥ 3,8" (fat) |
| Urbana / híbrida / roadster | quadro aberto ou diamante, pneus médios; roadster com ângulos 66–67° |
| BMX | roda 20" (ISO 406), quadro pequeno, pneus largos; variantes race, flatland, park/vert, dirt, street |
| Dobrável | rodas 16" (410 mm), 20" (510 mm), até 24–26" ou 700c; dobras vertical, meia-dobra, triângulo; "portátil" < 410 mm |
| Cargueira | long john (≈ 100 kg), longtail, porteur (≈ 50 kg), triciclo (100–300 kg; ≈ 1 m³), stroller bike (45,4 kg) |
| Elétrica | motor no cubo ou central (**H**; não detalhado nas fontes) |

## 2. Medidas e geometria

| Item | Valor | Fonte |
| --- | --- | --- |
| Ângulo de coluna (estrada) | 71,25°–74° (LeMond Tête de Course); tipicamente 73° | geometria / guia de loja |
| Ângulo de coluna (MTB) | em geral ≈ 70°, até 60–62° em descida | Mountain bike / geometria |
| Ângulo do selim | ≈ 73° (estrada e MTB) | idem |
| Roadster | coluna e selim 66–67°; "sport roadster" 70–72°; avanço de garfo ≈ 76 mm (vs 40 mm em estrada); entre-eixos 43–47 pol | Bicycle frame |
| Estrada "all-round" | bainhas de corrente 410–415 mm; queda do movimento central 70–74 mm | guia de loja |
| Entre-eixos | race 985 mm; all-road 1010 mm | comparador de geometria |
| Stack / reach (tamanho médio) | race: reach 380–395 mm, stack 520–560 mm; endurance: stack 560–600 mm | guia de loja |
| Tamanho de quadro (médio) | 54–56 cm (estrada europeia); 46 cm ≈ 18,5 pol (MTB) | Bicycle frame |
| Caixa do movimento central | 68 mm (estrada atual), 70 mm (italiana), 73 mm (MTB inicial); queda de 50–60 mm em pista | Bicycle frame |
| Largura de cubo | 100 mm frontal; 130 mm traseiro estrada; 135 mm MTB; 142/150 mm freeride e descida; eixo passante 12/15/20 mm | Bicycle wheel |
| Rodas (ISO) | 622 (700c/29"), 584 (650B/27,5"), 559 (26"), 507 (24"), 406 (BMX 20"), 571 (650C) | Bicycle wheel |
| Raios | 24, 28, 32 ou 36; 40–48 em tandem/BMX | idem |

Pneus típicos: estrada 18–28 mm; 650B 40 mm; MTB ≥ 2". Pedersen dobrável (1900): ≈ 6,8 kg com rodas de 24". Pesos de quadro: aço de qualidade ≈ 2,5 kg (quadro e garfo).

Materiais: aço cromo-molibdênio (4130), alumínio (6061/7005), titânio (3Al-2,5V, 6Al-4V), carbono, magnésio (raro), escândio.

## 3. Técnica

- **Quadro diamante:** triângulo principal (tubo superior, tubo inferior, tubo do selim, tubo da direção) + triângulo traseiro (bainhas e escoras). Tubo superior inclinado em quadros "compactos" e de MTB. Termos: reach, stack, standover, bainha de corrente, escora, queda do movimento central.
- **Variações:** step-through (tubo superior baixo), recumbente, dobrável, monocoque, tandem, "penny-farthing".
- **Suspensão MTB:** rígida, hardtail, soft tail, full; curso de 38–50 mm nos primeiros garfos (anos 90), até 200 mm hoje.
- **Freios:** disco ou aro (estrada com patins mais curtos e largos que os de MTB); pedais clipless.
- **Transmissão:** desviador com 7–36 marchas; 1× com 9–12 pinhões; fixa/single speed; cubo interno.

## 4. Escolas e épocas

Penny-farthing (1870s) → bicicleta de segurança (diamante) → roadster inglesa → estrada italiana/lug de aço → MTB californiana (anos 70–80; 26") → alumínio de tubo grosso (anos 90) → carbono (2000+) → 29", 27,5" e geometria "longa e baixa" (2015+). **A verificar** as datas com fonte própria (só as ordens de grandeza vêm da Wikipedia).

## 5. Customização proposta (`bicycle.*`)

| Chave | Tipo | Valores/limites |
| --- | --- | --- |
| `bicycle.type` | part | road, gravel, mtb, city, bmx, folding, cargo, fat |
| `bicycle.frameSize` | int | 44–62 cm (estrada); 14–22 pol (MTB) |
| `bicycle.frameShape` | part | diamond, step-through, mixte, recumbent, cantilever (H) |
| `bicycle.headAngle` / `bicycle.seatAngle` | float | 60–74° / 66–75° |
| `bicycle.wheelbaseMm` | float | 900–1250 |
| `bicycle.wheelSize` | part | 700c, 29, 27.5, 26, 24, 20, 16 |
| `bicycle.tireWidthMm` | float | 18–97 (ISO largura) |
| `bicycle.rimDepthMm` | float | 15–80 (**H**; fonte só cita "mais fundo = mais aerodinâmico") |
| `bicycle.spokeCount` | int | 16–48 |
| `bicycle.handlebar` | part | drop, flat, riser, bullhorn, cruiser, bmx |
| `bicycle.suspension` | part | rigid, hardtail, full (curso 0–200 mm) |
| `bicycle.brakeType` | part | rim, disc, coaster |
| `bicycle.drivetrain` | part | singlespeed, derailleur, hub, 1x |
| `bicycle.fenders`, `bicycle.rack`, `bicycle.basket`, `bicycle.kickstand`, `bicycle.bell` | bool | acessórios urbanos |
| `bicycle.cargoType` | part | none, longtail, longjohn, porteur, trike |
| `bicycle.material` | enum | steel, aluminium, carbon, titanium (altera textura e tubo) |

## 6. Animação

Esterço (garfo + guidão), giro das rodas, pedal e corrente (rotação do pedivela com a corrente acompanhando), cavalete, curso da suspensão, **dobra** (hinge) para dobráveis, freio (pastilha). Pivôs: `handlebar-steer` (já previsto), `crank-spin`, `kickstand`, `fold-hinge` (novo).

## 7. Regras

`BIKE_WHEELBASE_RANGE` por tipo; `BIKE_TIRE_TOO_WIDE_FOR_FORK/FRAME`; `BIKE_HEAD_ANGLE_RANGE`; `BIKE_FOLD_NEEDS_SMALL_WHEEL` (dobrável usa ≤ 26"); BMX exige 20".

## 8. Módulos

`wheel-set` v3 com **raios** (arame), aro sem pneu de borracha espessa e **cubo com eixo**; `seating` com selim; nenhum `powertrain` (elétrica seria variante, ADR-03). Motor de varredura de tubos para quadro.

## 9. Não verificado

Medidas de quadro de BMX e dobrável (as fontes não trazem números); folga de pneu; altura do selim; tabelas de tamanho por altura do ciclista.
