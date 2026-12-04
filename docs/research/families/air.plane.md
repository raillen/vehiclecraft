# Pesquisa — `air.plane` (avião de hélice e a jato)

[Índice](README.md) · [Ficha (esqueleto)](../../vehicles/families/air.plane.md)

Estado: **pesquisa**. Fontes: [Cessna 172](https://en.wikipedia.org/wiki/Cessna_172), [Piper PA-28](https://en.wikipedia.org/wiki/Piper_PA-28_Cherokee), [Airbus A320 family](https://en.wikipedia.org/wiki/Airbus_A320_family), [Boeing 737 NG](https://en.wikipedia.org/wiki/Boeing_737_Next_Generation), [Boeing 747](https://en.wikipedia.org/wiki/Boeing_747), [F-16](https://en.wikipedia.org/wiki/General_Dynamics_F-16_Fighting_Falcon), [Wing configuration](https://en.wikipedia.org/wiki/Wing_configuration), [Aspect ratio](https://en.wikipedia.org/wiki/Aspect_ratio_(aeronautics)), [Dihedral](https://en.wikipedia.org/wiki/Dihedral_(aeronautics)), [Landing gear](https://en.wikipedia.org/wiki/Landing_gear).

## 1. Taxonomia

- **Posição da asa:** baixa, média, ombro, alta, parasol; **biplano** (duas asas empilhadas; mais comum até os anos 1930), triplano (breve na 1ª Guerra), **delta** (borda de ataque varrida, borda de fuga reta; baixa carga alar, área molhada grande), **enflechada** (menos arrasto transônico; fraca perto do estol), **enflechada para frente** (evita certos problemas de estol; exige rigidez), tandem.
- **Empenagem:** convencional, canard (comum nos pioneiros e no Saab Viggen), três superfícies, tandem, cauda externa (superfícies fora das pontas), sem cauda (estabilidade pela asa). T-tail, cruciforme, V e dupla viga **não** foram cobertos na página consultada: **a verificar**.
- **Trem de pouso:** triciclo (nariz + dois principais; padrão moderno), convencional/taildragger (mais difícil de operar), bicicleta/tandem com apoios nas asas (Harrier, U-2), quadriciclo (B-52), multi-ciclo; fixo (antigo) ou retrátil (reduz arrasto), semi-retrátil; flutuadores, hidro-esquis, esquis; barco voador com casco e flutuadores laterais.
- **Motores:** pistão (hélice), turbo-hélice, turbofan (A320 e 737), quatro motores (747); posições (nariz, asa, cauda) **não** foram cobertas.
- **Classes de uso:** aviação geral, linha (narrow-body, wide-body), caça, carga.

## 2. Medidas de referência

| Avião | Dados | Fonte |
| --- | --- | --- |
| Cessna 172R | comprimento 8,28 m · envergadura 11,00 m · altura 2,72 m · área 16,2 m² · perfil NACA 2412 modificado · vazio 767 kg · asa alta, trem triciclo · 172S: MTOW 1.157 kg, Lycoming IO-360 de 180 hp | [Cessna 172](https://en.wikipedia.org/wiki/Cessna_172) |
| Piper PA-28 | asa baixa; **stabilator**; trem triciclo; Archer: 180 hp; envergadura/área não trazidas pela página | [PA-28](https://en.wikipedia.org/wiki/Piper_PA-28_Cherokee) |
| Airbus A320 | comprimento 37,6 m · envergadura 33,91 m · área da asa 124 m² · enflechamento 25° (família) · diâmetro externo da fuselagem 3,95 m · largura da cabine 3,7 m · 150–186 lugares; A319 33,8 m, 124–156 lugares; A321 44,5 m, 128 m², 185–230 lugares | [A320](https://en.wikipedia.org/wiki/Airbus_A320_family) |
| Boeing 737-800 | comprimento 39,47 m · envergadura 35,79 m com winglets / 34,32 m sem · área 124,60 m² · largura da fuselagem 3,76 m · 2 × CFM56-7B26 (117 kN) · MTOW 79.016 kg · 160–175 lugares | [737 NG](https://en.wikipedia.org/wiki/Boeing_737_Next_Generation) |
| Boeing 747 | enflechamento 37,5° · Mach 0,84–0,88 · quatro motores · "corcunda": cabine ≈ 0,79 m acima do piso principal; 747-400 com 416–524 passageiros | [747](https://en.wikipedia.org/wiki/Boeing_747) |
| F-16 | asa delta cortada com mistura asa-fuselagem · canopy "bolha" · empenagem convencional com estabilizadores móveis ("stabilator") e duas **aletas ventrais** · entrada de ar fixa sob a fuselagem · Mach > 2 | [F-16](https://en.wikipedia.org/wiki/General_Dynamics_F-16_Fighting_Falcon) |

**Razões (calc.):** alongamento (AR = b²/S): Cessna 172R **7,47**; A320 **9,27**; 737-800 **9,45** (sem winglets) e **10,28** (com winglets); a fonte cita Piper PA-28 5,6, A380 7,8, 787/A350 9,5, Dash 8 Q400 12,8, ASH 31 (planador) 33,5, Eta (motoplanador) 51,33, Concorde 1,55. Comprimento ÷ envergadura: 172 = 0,75; A320 = 1,11; 737-800 = 1,15. Área por envergadura² (cordas médias): 172 = 0,134; A320 = 0,108.

Efeito: alto AR reduz o arrasto induzido (CD = CD0 + CL²/(π·e·AR)); asas de AR baixo aparecem em caças.

## 3. Técnica

- **Diedro:** ângulo para cima; **anedro** (para baixo) em Tu-134/154, Harrier, An-124, C-5; **poliédrico** em planadores e F-4. Asa alta precisa de menos diedro físico (≈ 5° de diedro efetivo a mais que a baixa) e a baixa precisa de mais; enflechamento adiciona ≈ 1° de diedro efetivo por 10°. Boeing 737 e A380 têm diedro (para folga das pontas). Valores típicos "1–5°": **não** confirmados pela fonte.
- **Fuselagem:** circular em jatos de linha (A320: 3,95 m externo); 737-800: 3,76 m.
- **Winglets:** aumentam a envergadura efetiva (737-800: +1,47 m).
- **Trem de pouso de jatos:** Boeing 777 com 12 rodas principais em dois bogies de três eixos; A340-500/600 com bogie de 4 rodas; A321neo com rodas duplas; A350-900 com 4 rodas; A380 com 20 rodas principais; 747-100 com 16 rodas em 4 pernas; C-5 com 24; An-225 com 28 principais e 4 no nariz.
- **Perfil:** NACA 2412 modificado na 172.
- **Hélice vs jato:** hélice com diâmetro e passo (**H**; não pesquisado); turbofan com nacela sob a asa (A320, 737), motores na cauda (**H**).

## 4. Escolas e épocas

Pioneiros (canard, biplano, triplano) → monoplano de metal (anos 30) → jatos enflechados (anos 50) → linha moderna de asa baixa e motores sob a asa → fly-by-wire e winglets (A320 1987; 737NG anos 90) → composto (787 e A350, AR 9,5). Geral: **Cessna** (asa alta, tipo "monoplano utilitário"), **Piper** (asa baixa), **caças** (delta, enflechada, bolha). **A verificar** com fontes.

## 5. Customização proposta (`plane.*`)

| Chave | Tipo | Valores/limites |
| --- | --- | --- |
| `plane.class` | part | light-ga, airliner, cargo, fighter, trainer, seaplane, glider, historic |
| `plane.wingPosition` | part | high, mid, low, shoulder, parasol |
| `plane.wingPlanform` | part | rectangular, tapered, swept, delta, forward-swept, elliptical |
| `plane.wingConfig` | part | monoplane, biplane, triplane, tandem |
| `plane.spanMeters` | float | 6–80 |
| `plane.lengthMeters` | float | 5–75 |
| `plane.aspectRatio` | float | 1,5–35 (derivado ou definido) |
| `plane.sweepDegrees` | float | 0–60 |
| `plane.dihedralDegrees` | float | −6 a +8 |
| `plane.wingtip` | part | plain, winglet, blended, raked |
| `plane.tailType` | part | conventional, t-tail, cruciform, v-tail, twin-boom, canard, tailless |
| `plane.engineType` | part | piston, turboprop, turbofan, turbojet |
| `plane.engineCount` | int | 1–6 |
| `plane.enginePosition` | part | nose, wing, rear, pusher, centerline |
| `plane.gearType` | part | tricycle, taildragger, bicycle, quadricycle, floats, skids |
| `plane.gearRetractable` | bool | — |
| `plane.mainWheelCount` | int | 2–28 |
| `plane.cockpit` | part | open, enclosed, bubble, flight-deck |
| `plane.cabinWindows` | part | small-oval, large, none |
| `plane.livery` | part | airline, military, civil, bare-metal, camo |

## 6. Animação

Hélice (giro), **flaps** (rotação em torno do bordo de fuga), **ailerons** (± 20–25°, **H**), **leme e profundor** (± 25°, **H**), **trem de pouso** (rotação de recolhimento), portas de carga, escadas, spoilers, **reversores**, luzes de navegação e anticolisão (strobe), cinto/portas da cabine. Pivôs: `aileron`, `landing-gear`, `rudder`, `elevator`, `flap` (alguns já previstos).

## 7. Regras

`PLANE_AR_RANGE` por classe (≈ 5–8 aviação geral; 7–10 linha; 1,5–4 caça; 20–40 planador); `PLANE_GEAR_TRACK` (bitola ≥ 25–35% da envergadura para estabilidade em solo, **H**); `PLANE_SWEEP_NEEDS_JET` (enflechamento > 20° só turbofan/turbojet); `PLANE_PROP_CLEARANCE` (diâmetro vs altura do eixo).

## 8. Módulos

`wing-set` (novo: planta, perfil, diedro, enflechamento, flaps, ailerons), `propulsion` (hélice, turbofan, jato), `wheel-set` (trem retrátil e bogies), `glazing` (cockpit), `lights`.

## 9. Não verificado

Medidas do Piper Archer, do 747-400 e do F-16C (as páginas só trouxeram fragmentos); ângulos de diedro típicos; T-tail, cruciforme e V-tail; posições de motor; envergadura e comprimento do A320neo e 787.
