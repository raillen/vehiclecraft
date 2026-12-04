# Pesquisa — `ground.bus`

[Índice](README.md) · [Ficha (esqueleto)](../../vehicles/families/ground.bus.md)

Estado: **pesquisa**. Fontes: [Bus](https://en.wikipedia.org/wiki/Bus), [School bus](https://en.wikipedia.org/wiki/School_bus), [Articulated bus](https://en.wikipedia.org/wiki/Articulated_bus), [Double-decker bus](https://en.wikipedia.org/wiki/Double-decker_bus), [Mercedes-Benz Citaro](https://en.wikipedia.org/wiki/Mercedes-Benz_Citaro) e a resolução CONTRAN 210/2006 ([Guia do TRC](https://guiadotrc.com.br/publicacao/resumo-da-resolucao-21006-do-contran/32254)).

## 1. Taxonomia

| Tipo | Traços |
| --- | --- |
| Urbano (transit) | piso alto ou baixo ("low-floor"/"low-entry"), 2–4 portas, motor traseiro, 30–100 passageiros |
| Rodoviário (coach) | bancos altos reclináveis com cinto, bagageiro sob o piso, piso alto, elevador de cadeira |
| Midi/minibus | cargas menores |
| Articulado | ≈ 18 m, 3 eixos, fole; 94–120 passageiros |
| Biarticulado | ≈ 25 m, ≈ 200 passageiros (BRT) |
| Dois andares | UK: 9,5–11,1 m (alguns 12 m); coach de dois andares 12 m, novos ≈ 13,75 m |
| Escolar (América do Norte) | tipos A (chassi de van), B, C (capô convencional sobre caminhão médio, ≈ 70% da produção), D (estilo transit) |
| Aberto (turístico), trólebus, guiado | nicho |

## 2. Medidas e limites legais

| Referência | Dado | Fonte |
| --- | --- | --- |
| Citaro K (midi) | 10.633 mm (a página também cita 10,5 m); 2 eixos; 2–3 portas | [Wikipedia](https://en.wikipedia.org/wiki/Mercedes-Benz_Citaro) |
| Citaro solo | 12.135 mm; 2 eixos; 2–3 portas | idem |
| Citaro G (articulado) | 18.125 mm; 3 eixos; 3–4 portas | idem |
| Citaro (família) | largura 2.550 mm; altura 3.130 mm; 20–58 lugares sentados + 26–152 em pé; 1–5 portas | idem |
| Ônibus escolar | largura máx. 102 pol (2,59 m); comprimento máx. 45 ft (13,7 m); 66–90 passageiros; amarelo "National School Bus Glossy Yellow" (1939) | [School bus](https://en.wikipedia.org/wiki/School_bus) |
| UK dois andares | altura normal de coach 4,38 m; limite total com reboque ou articulado 4,95 m; articulado 18,65 m; rígido 15 m (3 eixos) e 13,5 m (2 eixos) | [Double-decker](https://en.wikipedia.org/wiki/Double-decker_bus) |
| UE | altura máx. 4 m; rígido 13,5 m (eixo traseiro simples) ou 15 m (duplo); largura 2,55 m | [Bus](https://en.wikipedia.org/wiki/Bus) |
| EUA/Canadá/México | largura 2,6 m; sem comprimento máximo | idem |
| Japão (dois andares) | 3,8 m de altura e 12,0 m de comprimento | Double-decker |
| Brasil | largura 2,60 m; altura 4,40 m; 14 m rígido; **urbano de 15 m com terceiro eixo direcional**; rodoviário 8×2 até 15 m; articulado 18,60 m | Guia do TRC |

Um Mercedes Citaro de 12 m tem proporção comprimento/largura ≈ 4,76 e comprimento/altura ≈ 3,88 **(calc.)**.

## 3. Técnica

- **Motor:** dianteiro (escolar, microônibus, derivados de caminhão), central (coaches, quase extinto pelos pisos baixos), **traseiro** (urbano moderno, padrão por operação com um só funcionário).
- **Portas:** ônibus antigos tinham entrada traseira e o motorista à frente; dois andares antigos usavam plataforma traseira aberta (abandonada por segurança); hoje entrada dianteira e portas múltiplas. Dois andares com uma ou duas escadas (Leyland Atlantean, 1965, foi concebido para um só funcionário).
- **Articulação:** fole interno e externo, placa de piso, junta logo atrás do eixo central; arranjo comum: 2 eixos na frente, 1 atrás; o eixo motriz pode estar nas seções dianteira ou traseira; eixo traseiro esterçante em alguns; eixo "tag" para carga.
- **Escolar:** estrutura com assentos compartimentados e acolchoados; luzes vermelhas e âmbar, **braço de parada** octogonal (≥ 45 cm), braço de cruzamento no para-choque, espelhos convexos e "crossview", saídas de emergência, fita refletiva, câmeras.
- **Piso:** alto (maioria no século XX) ou baixo, com suspensão a ar "ajoelhante" e rampa; coaches usam elevador, não piso baixo.
- **Altura:** o dois andares "highbridge" é ≈ 20 cm mais alto que um coach.

## 4. Escolas e épocas

Ônibus de fachada reta e capô (anos 40–60) → monobloco de nariz reto (60–80) → piso baixo e janelas panorâmicas (anos 90+) → elétricos e híbridos com baterias no teto (2010+; BYD em Londres em 2015; Switch EiV22 na Índia em 2022; biarticulado elétrico em Goiânia em 2026). Escolas regionais: **europeia** (Citaro, Volvo 7900), **britânica** (dois andares Routemaster 1956, Enviro400 e 500), **americana** (escolar amarelo, transit de 12 m), **brasileira** (BRT e rodoviário 8×2; **H** carrocerias nacionais não pesquisadas), **chinesa** (Yutong, BYD).

## 5. Customização proposta (`bus.*`)

| Chave | Tipo | Valores/limites |
| --- | --- | --- |
| `bus.type` | part | city, coach, midi, school, articulated, bi-articulated, double-decker, open-top, trolley |
| `bus.lengthMeters` | float | 6,0–25,0 (limitado por região) |
| `bus.widthMeters` | float | 2,0–2,6 |
| `bus.heightMeters` | float | 2,6–4,5 |
| `bus.floorHeight` | part | high, low-entry, low-floor |
| `bus.engineLayout` | part | rear, front, mid |
| `bus.doorLayout` | part | 1, 2, 3, 4 portas e lado |
| `bus.windowStyle` | part | opening, tinted, panoramic, school-sash |
| `bus.destinationSign` | part | none, front, front-and-side (**H**) |
| `bus.roofPod` | part | none, ac, battery, hybrid-pod |
| `bus.seating` | part | transit, coach, school-bench, mixed |
| `bus.livery` | part | solid, two-tone, school-yellow, stripe |
| `bus.region` | enum | eu, us, uk, br, jp (muda limites e portas) |

## 6. Animação

Portas (plug, folding, de correr; lado direito), **rampa e ajoelhamento** (translação em Y da suspensão), braço de parada e braço de cruzamento, escada, articulação do fole (rotação em torno do eixo vertical), limpador de para-brisa e **placa de destino** (**H**), luzes de pare e seta, rodas e esterço (inclusive eixo traseiro contra-esterçante).

## 7. Regras

`BUS_LENGTH_LIMIT` por região e número de eixos (UE 13,5/15 m; BR 14 m, 15 m com terceiro eixo, 18,6 m articulado); `BUS_WIDTH_LIMIT` (2,55 m UE; 2,6 m demais); `BUS_HEIGHT_LIMIT` (UE 4,0 m; UK 4,95 m; JP 3,8 m); `BUS_DOORS_PER_LENGTH` (≥ 2 portas acima de 10 m, **H**); `BUS_ARTICULATION_NEEDS_THREE_AXLES`.

## 8. Módulos

`wheel-set` com 2–3 eixos e esterço traseiro; `glazing` com janelas contínuas e fixas; `lights`; `powertrain` (traseiro, bateria no teto); `seating` com fileiras (`bus-rows` já proposto) e corredor. **Novo:** módulo de **abertura de porta** e **fole**.

## 9. Não verificado

Entre-eixos, altura do piso e ângulo de entrada do Citaro; dimensões do Volvo 7900 e de modelos brasileiros; resolução CONTRAN em vigor (882/2021 segundo o Guia do TRC; não li o texto).
