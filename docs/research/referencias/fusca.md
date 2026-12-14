# Referência — Fusca (`car.fusca`)

[Referências](README.md) · [ground.car](../../vehicles/families/ground.car.md#5-presets) · [ADR-20](../../decisoes/adr-20-silhuetas-classicas.md)

Ficha feita em 13/12/2026. Ela compara o nosso preset com o carro real, vista por vista, e lista o que corrigir. Nenhuma imagem de terceiros foi copiada: aqui ficam os links e os números medidos neles.

**Resumo:** depois dos ajustes de preset de 13/12/2026, as medidas de fábrica batem (comprimento, largura, altura, eixos, pneu e para-brisa). A forma ainda é de cupê dos anos 40. Os três defeitos que mais pesam são o teto, que culmina cedo e desce em reta; a cabine, que é uma caixa de lados retos; e os para-lamas, que são aros finos e não volumes.

## 1. Fontes

| Fonte | O que dá | Licença |
| --- | --- | --- |
| [Outlines — VW Beetle 1200 Type 1, 1967](https://getoutlines.com/blueprints/7289/1967-volkswagen-beetle-1200-type-1-sedan-blueprints) ([imagem](https://getoutlines.com/blueprints/car/volkswagen/volkswagen-beetle-1200-type1-1967.gif), 946 × 1346 px) | Blueprint com lateral (dos dois lados), topo, frente e traseira, na mesma escala | CC BY 4.0, segundo a página; sem autor citado |
| [Carros na Web — Fusca 1300, 1969](https://www.carrosnaweb.com.br/fichadetalhe.asp?codigo=8612) e [1970](https://www.carrosnaweb.com.br/fichadetalhe.asp?codigo=19245) | Medidas de fábrica do modelo brasileiro | Dados factuais |
| [Air Cooled BR — ficha do Fusca 1300](https://www.aircooledbr.com.br/p/ficha-tecnica-fusca-1300.html) | Confirma comprimento, largura, altura e entre-eixos | Dados factuais |
| [Wikipedia — Volkswagen Beetle](https://en.wikipedia.org/wiki/Volkswagen_Beetle) | Faixa de medidas de 1938 a 2003 e mudanças por ano (aro 15" a partir de 1952; janelas maiores em 1965) | CC BY-SA |
| [Clube do Fusca RN — rodas originais](http://www.clubedofuscarn.com.br/index.php/originais/105-rodas-padrao-original) | Pneu 5.60-15 diagonal; rodas de 5 furos até 1974, de 4 furos a partir de 1970 | Dados factuais |

**Falta nas fontes:** fotos reais das seis vistas com licença livre. O blueprint cobre lateral, topo, frente e traseira; as duas vistas de três-quartos ficam sem referência própria por enquanto.

## 2. Medidas de fábrica (Fusca 1300, 1967–1970)

| Medida | Real | Nosso antes | Depois do ajuste (13/12) |
| --- | --- | --- | --- |
| Comprimento total (com para-choques) | 4070 mm | 4224 mm | 4074 mm ✅ |
| Largura total | 1540 mm | 1640 mm | 1541 mm ✅ |
| Altura | 1500 mm | 1500 mm | 1500 mm ✅ |
| Entre-eixos | 2400 mm | 2399 mm | 2399 mm ✅ |
| Balanço dianteiro (do para-choque ao eixo) | 724 mm (medido no blueprint) | 825 mm | 710 mm ✅ |
| Balanço traseiro | 969 mm (medido no blueprint) | 1000 mm | 964 mm ✅ |
| Bitola dianteira / traseira | 1305 / 1288 mm | não medido | não medido |
| Vão livre | 152 mm | 150 mm | 150 mm ✅ |
| Pneu | 5.60-15 diagonal (≈ 643 mm de diâmetro; radial equivalente 165/80 R15) | 155/80 R15 (629 mm) | 165/80 R15 (645 mm) ✅ |

Os números do nosso preset vêm de `captures/referencias/fusca/report.json` (`metadata.dimensions`) e da medição da captura lateral. O comprimento passa do parâmetro porque os para-choques ficam fora dele: com `car.lengthMeters` 3,93 o total dá 4074 mm.

## 3. Como foi medido

1. **Blueprint:** a imagem foi aberta no navegador e lida pixel a pixel num `<canvas>`. A lateral tem 855 px de ponta a ponta; com 4070 mm reais, cada pixel vale 4,76 mm. A altura medida (313 px = 1490 mm) bate com os 1500 mm oficiais, o que confirma a escala.
2. **Nosso carro:** `node scripts/capture.mjs --out captures/referencias/fusca --shot car.fusca:<vista>` nas seis vistas (WebGL com SwiftShader). A captura lateral é ortográfica; a mesma leitura de pixels dá 3,80 mm por pixel.
3. **Comparação:** a altura do contorno de cima foi lida em frações iguais do comprimento total nos dois desenhos.

Captura das seis vistas do nosso Fusca (estado de 13/12/2026, com as mudanças ainda não commitadas): [fusca-seis-vistas-2026-12-13.jpg](../capturas/fusca-seis-vistas-2026-12-13.jpg).

## 4. Perfil lateral (altura do contorno de cima)

A frente está em 0 %. Valores em mm acima do chão.

| Posição no comprimento | 5 % | 15 % | 25 % | 35 % | 45 % | 55 % | 65 % | 70 % | 75 % | 80 % | 90 % | 95 % |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Real | 586 | 938 | 1019 | 1195 | 1461 | **1490** | 1461 | 1409 | 1328 | 1181 | 795 | 452 |
| Nosso | 757 | 871 | 928 | 1209 | **1502** | 1437 | 1281 | 1198 | 1110 | 1026 | 829 | 665 |
| Diferença | +171 | −67 | −91 | +14 | +41 | −53 | **−180** | **−211** | **−218** | −155 | +34 | +213 |
| Domo (`generatorVersion` 22) | 782 | 883 | 938 | 1183 | 1425 | **1500** | 1456 | 1392 | 1291 | 1156 | 788 | 591 |
| Diferença | +196 | −55 | −81 | −12 | −36 | +10 | −5 | −17 | −37 | −25 | −7 | +139 |

A linha "Nosso" é a do commit `202932c`. A linha "Domo" é medida nas funções do perfil (`cabinTopAt` e `lowerTopAt`) depois do teto em cúpula de 13/12/2026, já com o comprimento de 3,93 m. Entre 35 % e 90 % o erro caiu de até 218 mm para até 37 mm. Continuam fora o bico (+196 mm, defeito 5) e a cauda a 95 % (+139 mm).

**Leitura:**
- O ponto mais alto do teto real fica entre 51 % e 58 % do comprimento. O nosso fica em 44–46 %.
- Atrás do ponto mais alto, o real é uma cúpula: perde só 30 mm até 65 % e depois cai cada vez mais rápido. O nosso desce em reta desde o topo, por isso falta até 218 mm de volume em cima do motor.
- Na frente, o capô real sobe em curva contínua do bico (586 mm) até a base do para-brisa (1033 mm a 30 %). O nosso tem o bico alto e arredondado (757 mm) e o capô baixo perto do para-brisa (928 mm a 25 %).
- A cauda real termina baixa (452 mm a 95 %); a nossa termina alta e cega (665 mm).

**Para-brisa:** no blueprint, o vidro sobe 200 mm para avançar 190 mm, cerca de **43° a partir da vertical**. O preset está em 37° (era 40° no commit `202932c`), ou seja, a mudança não commitada afastou o valor do real.

## 5. Frente e traseira (largura em cada altura)

Largura de cada linha dividida pela largura máxima da vista.

| Altura (fração da altura total) | 98 % | 95 % | 90 % | 80 % |
| --- | --- | --- | --- | --- |
| Real (frente) | 0,50 | 0,65 | 0,75 | 0,82 |
| Nosso (frente, v16) | 0,56 | 0,61 | 0,63 | 0,66 |
| Nosso (frente, v22) | 0,47 | 0,66 | 0,76 | 0,78 |

**Leitura:** a cabine real tem forma de maçã: alarga sem parar do teto até a cintura. A nossa é uma caixa de lados quase verticais (de 0,61 a 0,66 em 15 % da altura) que depois pula para a largura toda. Largura ÷ altura da vista de frente: real 1,02, nosso 1,10.

**Depois da cabine maçã (v22):** o teto virou meia elipse no sentido da largura (canto de 0,12 m de altura por 0,48 m de largura, `DOMED_CABIN_SECTION`), com lados quase retos e base mais larga. A diferença para o real caiu de até 0,21 para no máximo 0,08 da largura; a maior sobra fica perto da cintura (70 %: real 0,88, nosso 0,80), onde a base da estufa ainda é 5 cm mais estreita. O topo do vidro lateral fica a 1,36 m, como no carro real.

## 6. Defeitos, em ordem de impacto

| # | Defeito | Real | Nosso | Tipo de correção |
| --- | --- | --- | --- | --- |
| 1 | **Teto e traseira** | Cúpula com topo a 55 %, traseira convexa até a cauda baixa | Topo a 45 %, reta até a cauda alta | ✅ Feito (v22): topo a 55 % e rampa em parábola tangente ao teto até a cintura (`ERA_ROOF_PROFILE_OVERRIDES`, `ERA_DOMED_FASTBACK_SEDAN`). Falta a cauda baixa: +139 mm a 95 % |
| 2 | **Seção da cabine** | Maçã: 0,50 → 0,82 da largura | Caixa: 0,56 → 0,66 | ✅ Em boa parte (v22): teto em meia elipse transversal (`DOMED_CABIN_SECTION`, `roofCornerWidth`), corpo 6 cm mais largo dentro dos para-lamas (`PONTOON_BODY_INSET` 0,025) e `car.tumblehomeRatio` 0,06. Diferença máxima 0,08 da largura (§5); falta alargar a base da estufa perto da cintura |
| 3 | **Para-lamas** | Volumes bojudos, bem destacados do corpo, unidos pelo estribo | Aros finos em volta da roda | Gerador: para-lama pontão com volume (ADR-20 já anota que não afinam nas pontas) |
| 4 | **Faróis** | Na ponta de cima dos para-lamas dianteiros, virados para a frente, com aro cromado | Do lado do corpo, atrás do para-lama, virados para fora | Gerador: socket do farol na ponta do para-lama pontão |
| 5 | **Bico e capô** | Bico baixo; capô sobe em curva contínua até o para-brisa, com friso central | Bico alto e bulboso; capô baixo junto ao para-brisa | Gerador (frente `domed`) + parâmetro. Com o carro mais curto, a normal da penúltima fatia do capô (z = 1,504) desvia 0,47°, acima do limite de 0,3° de `tests/seam-shading.test.ts` (efeito de borda; ver CHANGELOG de 13/12/2026) |
| 6 | **Janelas laterais** | Janela da porta com cantos de cima arredondados e quebra-vento; janela traseira em forma de "D" | Janela da porta trapezoidal; janela traseira triangular | Gerador: contorno arredondado das janelas |
| 7 | **Vidro traseiro** | Janela pequena e oval logo abaixo do teto | Retângulo largo | Em parte (v22): o vidro fica no topo do domo, na metade de cima da rampa medida ao longo do carro (64–74 %). Falta o contorno oval |
| 8 | **Comprimento e balanço dianteiro** | 4070 mm; balanço dianteiro 724 mm | 4224 mm; 825 mm | ✅ Feito: `car.lengthMeters` 4,08 → 3,93, `car.frontOverhangRatio` 0,46 → 0,43 |
| 9 | **Largura total** | 1540 mm | 1640 mm | ✅ Feito: `car.widthMeters` 1,55 → 1,45 |
| 10 | **Para-choques** | Lâmina fina com garras verticais; dois escapes sob a traseira | Barra larga e chata; engate no lugar dos escapes | Gerador: estilo de para-choque com garras |
| 11 | **Calotas** | Domo liso com o logotipo no centro | Calota com recortes que parecem raios | Gerador: estilo de calota lisa |
| 12 | **Retrovisores** | Um pequeno e redondo, na porta do motorista | Dois grandes e quadrados | ✅ Paliativo: `car.mirrors` desligado. Falta um estilo pequeno e redondo, só do lado do motorista |
| 13 | **Pneu** | 5.60-15 (≈ 643 mm) | 155/80 R15 (629 mm) | ✅ Feito: 155 → 165 mm de largura |
| 14 | **Para-brisa** | ≈ 43° da vertical | 37° | ✅ Feito: 43° |

Os itens 8, 9, 12, 13 e 14 eram só de preset e foram aplicados em 13/12/2026 (medidas na §2). Os itens 1 a 6, 10 e 11 pedem mudança no gerador e, pelas regras do AGENTS.md, bump de `generatorVersion` e golden regerado.

## 7. O que não foi verificado

- As vistas de três-quartos não têm referência real; foram comparadas só a olho com o blueprint.
- Bitolas, altura da cintura e ângulo do vidro traseiro não foram medidos no nosso carro.
- O blueprint é do Beetle 1200 alemão de 1967. O Fusca brasileiro 1300 tem as mesmas medidas principais segundo as fichas acima, mas detalhes (lanternas, para-choques) mudaram por ano.
- Depois dos ajustes, só lateral, frente e topo foram recapturadas (`captures/referencias/fusca-v2/`).
- A cabine maçã foi capturada em frente, três-quartos, traseira três-quartos e lateral (`captures/referencias/fusca-v4/`) e no LOD 1 (`fusca-v4-lod/`). A comparação antes/depois está em `captures/referencias/fusca-cabine-antes-depois.png`. Com o canto mais largo, o vidro traseiro ficou mais estreito; não foi medido contra o blueprint.
- O domo foi capturado em lateral, três-quartos, traseira três-quartos e traseira (`captures/referencias/fusca-v3/`). A comparação lateral antes/depois está em `captures/referencias/fusca-domo-antes-depois.png`.
