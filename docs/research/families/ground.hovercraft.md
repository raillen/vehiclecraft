# Pesquisa — `ground.hovercraft`

[Índice](README.md) · [Ficha (esqueleto)](../../vehicles/families/ground.hovercraft.md)

Estado: **pesquisa**. Fontes: [Hovercraft](https://en.wikipedia.org/wiki/Hovercraft), [SR.N4](https://en.wikipedia.org/wiki/SR.N4), [LCAC](https://en.wikipedia.org/wiki/Landing_Craft_Air_Cushion).

## 1. Taxonomia

| Classe | Exemplos e capacidade |
| --- | --- |
| Corrida/solo | 0,2–0,3 t, 30–50 kW instalados, ≈ 150 kW/t |
| Recreativo | até 4 pessoas |
| Utilitário/passageiros | SR.N6 (≈ 107 kN, 780 kW, 72 kW/t, 50 nós) |
| Balsa | SR.N4 Mk I: 250 passageiros e 30 carros; Mk II: 278/36; Mk III: 418/60; N500 Naviplane: 400 passageiros, 55 carros e cinco ônibus |
| Militar de desembarque | LCAC; classe Zubr (a maior já construída, segundo a fonte) |

## 2. Medidas de referência

| Modelo | Dados | Fonte |
| --- | --- | --- |
| SR.N4 Mk I | 39,68 m de comprimento; 165 t; 4 × 3.400 shp (Proteus); 65 nós; 4 hélices de 19 ft (5,8 m) em dois pares de pilones sobre o teto | [SR.N4](https://en.wikipedia.org/wiki/SR.N4) |
| SR.N4 Mk III | 56,38 m × 23,77 m (boca); 11,48 m de altura nos apoios; 320 t; 4 × 3.800 shp; 70 nós; hélices de 21 ft (6,4 m); saia de 12 t | idem |
| LCAC | 26,80 m × 14 m (47 ft); 182 long tons (185 t) a plena carga; carga útil 60 short tons (até 75); 40+ nós a plena carga, 70+ máx.; rampa de proa 8,8 m, de popa 4,6 m; área de carga 168,1 m²; tripulação 5 | [LCAC](https://en.wikipedia.org/wiki/Landing_Craft_Air_Cushion) |
| SR.N6 (exemplo de cálculo da fonte) | área de colchão 140 m²; perímetro 50 m; frontal ≈ 30 m²; altura de voo ≈ 0,57 m (teórica) | [Hovercraft](https://en.wikipedia.org/wiki/Hovercraft) |
| SR.N1 | motor de 450 hp; altura de voo ≈ 23 cm (vulnerável a ondas); saia de 1,2 m (4 ft) no Mk V | idem |

Razões **(calc.)**: SR.N4 Mk III comprimento/boca = 2,37; altura/boca = 0,48; LCAC comprimento/boca = 1,91. Potência por tonelada: SR.N4 Mk III ≈ 8,8 kW/t (320 t e 2.800 kW na fonte).

## 3. Técnica

- **Princípio:** sopradores empurram um grande volume de ar sob o casco, criando um colchão levemente acima da pressão atmosférica; o ar escapa por fendas ou furos no perímetro; ao contrário de efeito-solo e hidrofólio, levanta parado.
- **Saia:** a primeira (Latimer-Needham) foi um anel duplo de borracha que afasta a cortina de ar do casco; U de folha única (Denys Bliss) mantém o canal aberto sob deformação; multi-saia (Jean Bertin) usa vários cilindros menores; saias em "dedos" (fingers) evoluíram do U. Bag e segmentada: não descritas pela fonte.
- **Sustentação vs propulsão:** um motor dirige o ventilador de sustentação e outros dão empuxo; em embarcações pequenas (SR.N6) um motor com caixa de redução; ou dutos que alimentam colchão e empuxo traseiro.
- **Leme e controle:** SR.N1 usava dois lemes verticais no fluxo de ar; empuxo pode ser dirigido para frente/trás diferencialmente para girar; SR.N4 e LCAC usam hélices esterçáveis em pilones.
- **Casco e materiais:** técnicas de aviação nos primeiros; AP1-88 e BHT130 em alumínio soldado com diesel; saia de tecido flexível ou borracha.

## 4. Escolas e épocas

Experimentos de 1930 (Levkov L-5: 70 nós) → SR.N1 (1959, travessia do Canal da Mancha) → SR.N6 → SR.N4 (balsa, anos 60–80) → N500 Naviplane (francesa, 74 nós) → LCAC e Zubr (militares) → recreativos leves. Escolas: **britânica** (SR), **francesa** (Bertin, Naviplane), **russa/ucraniana** (Zubr; **H** não detalhado), **americana** (LCAC).

## 5. Customização proposta (`hovercraft.*`)

| Chave | Tipo | Valores/limites |
| --- | --- | --- |
| `hovercraft.class` | part | solo, recreational, utility, ferry, military |
| `hovercraft.lengthMeters` | float | 2,5–60 |
| `hovercraft.beamRatio` | float | 0,4–0,6 (comprimento/boca 1,9–2,4 nos exemplos) |
| `hovercraft.skirtType` | part | bag, finger, segmented, multi-cylinder |
| `hovercraft.skirtHeightMeters` | float | 0,2–1,5 |
| `hovercraft.propulsion` | part | integrated-fan, separate-fans, ducted-props, pylon-props |
| `hovercraft.propCount` | int | 1–4 |
| `hovercraft.propDiameterMeters` | float | 0,4–6,4 (SR.N4: 5,8 e 6,4) |
| `hovercraft.hull` | part | open-deck, cabin, ferry-deck, ramp-bow |
| `hovercraft.rudderStyle` | part | twin-vertical, ducted, thrust-vectoring |
| `hovercraft.ramp` | part | none, bow, stern, bow-and-stern |
| `hovercraft.lights`, `hovercraft.glazing` | herdados | — |

## 6. Animação

Hélices (giro e esterço em torno de eixo vertical), ventilador de sustentação (giro), **saia inflando** (escala vertical do colchão com o vento), rampa de proa e de popa (rotação), lemes, luzes.

## 7. Regras

`HOVER_LIFT_POWER_TOO_LOW` (potência de sustentação x área de colchão: SR.N6 com ≈ 5,6 kW/m², **calc.**); `HOVER_SKIRT_TOO_TALL` para boca; `HOVER_PROP_CLEARANCE`; `HOVER_RAMP_NEEDS_OPEN_BOW`.

## 8. Módulos

`hull` com **colchão e saia**; `propulsion` (hélices em pilones); `glazing`, `lights`. Reusa a ideia de **pivô nas hélices** do `wheel-set`.

## 9. Não verificado

Altura da saia por classe; medidas do Zubr e N500; empuxo e pressão do colchão; dimensões de hovercraft recreativos.
