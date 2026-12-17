# Interior profundo — aparência e empacotamento

> Parte 3 da pesquisa. Resumo e ordem de entrega estão no [README](README.md).
> As proporções ergonômicas (H-point, SAE J1100/J941/J4003, ISO 10487) já estão no [dossiê](../dossie-pesquisa.md). Não repito: só aponto.

## Resposta curta

- O VehicleCraft já tem painel por época, volante com aro e raios, bancos com laterais e cabeceira, tapete e painéis de caixa de roda. **Falta tudo que dá "profundidade"**: console, alavanca de câmbio, pedais, freio de mão, santantônio, cintos/arneses e bancos de competição com furos de cinto.
- As normas da FIA dão números úteis e verificáveis para competição: tubo da gaiola, largura da fita do cinto, altura do encosto.
- O diâmetro do volante caiu de ~500 mm (anos 50) para 350–380 mm hoje; é o dado mais fácil de ligar ao parâmetro de época.

Legenda: **Estado** (existe / parcial / falta); **Dificuldade** (baixa, média, alta).

---

## 1. Bancos

Dados do repositório: `seating.frontStyle` (bucket, sport, bench), `upholstery`, `hPointHeightMm`; bancos com laterais, cabeceira e hastes; traseiro como banco único. Faixas de H-point: sedã/hatch 500–580, SUV 650–780, pickup 850–1050 mm ([seating.md](../../vehicles/modules/seating.md)).

| Variante | Forma | Dimensões (mm) | Fonte | Onde aparece | Estado | Dificuldade |
| --- | --- | --- | --- | --- | --- | --- |
| Normal | Assento + encosto retos, cabeceira ajustável | Concha de balde 457–559 × 457–610 (dossiê) | [dossiê](../dossie-pesquisa.md) | Maioria | existe | — |
| Esportivo com laterais | Abas altas no encosto e na almofada | sem fonte própria | — | Hot-hatch, esportivo | existe | — |
| Concha de competição, com furos de cinto | Casco de fibra, fendas para cinto 4/5/6 pontos, abertura de 3 cm entre pernas | Altura 880–920 (OMP, fibra); TGR de fibra 920 × 545 × 455; MOMO Daytona Evo: largura entre furos de cinto 365/380/400, encosto 870–900, assento ao meio do ombro 575–600 | [OMP, tabela](https://images.carid.com/omp/pdf/racingseats-size-chart-comparison.pdf) | Rally, pista, tuner | falta | média |
| Regras de banco FIA 8855-1999 | Suporte de pélvis ≥ 100 de altura sobre ≥ 200; almofada ≤ 50; validade de 5 anos; 20 G atrás, 15 G lateral | Gabarito 200 × 150 × 100 | [FIA, guia de bancos](https://www.fia.com/sites/default/files/fia_standard_guidelines_-_seats.pdf) | Competição homologada | falta | — |
| Banco corrido (bench) | Um assento largo contínuo | Largura ≈ 1,2–1,5 m (inferência minha, sem fonte) | — | Americano anos 50–70, pickup | existe | — |
| Luxo | Almofada espessa, apoios de cabeça largos, costura capitonê | sem fonte | — | Sedã de luxo | parcial (revestimento) | baixa |
| Traseiro rebatível | Encosto dividido (60/40) que cai sobre o assento | sem fonte | — | Hatch, SUV, perua | falta | média |
| Monoposto | Casco moldado ao piloto, deitado | sem fonte | — | F1, fórmulas | falta | alta |

---

## 2. Painel de instrumentos (por época)

Descrição por conhecimento geral (sem fonte baixada). Profundidade proposta do painel: 280–420 mm; quadro de instrumentos 300–380 mm; tela 8–15 pol ([dossiê](../dossie-pesquisa.md)).

| Época | Forma | Materiais e detalhes | Onde aparece | Estado | Dificuldade |
| --- | --- | --- | --- | --- | --- |
| Anos 60 | Chapa metálica pintada, reta e baixa; acabamento cromado; botões grandes | Faixa de metal na cor do carro | Clássico, muscle | parcial (multi-camadas por época) | média |
| Anos 80/90 | Plástico texturizado, formas quadradas; instrumentos em duas ou três cápsulas; saídas de ar retangulares | Plástico fosco, grelhas | Hatches, sedãs | parcial | média |
| Moderno | Painel baixo e largo com "tela flutuante" sobre o painel; saídas finas | Plástico macio, ripas de metal | Carros 2015+ | parcial | média |
| EV minimalista | Uma única tela central; quase sem botões | Painel limpo, régua fina | Tesla e similares | parcial | baixa |
| Competição | Painel nu, interruptores em fila, tela de dados pequena | Alumínio, fibra de carbono | Rally, circuito | falta | média |

### Instrumentos

| Tipo | Forma | Onde aparece | Estado |
| --- | --- | --- | --- |
| Mostradores redondos analógicos | Dois grandes (velocímetro, conta-giros) e pequenos | Clássico e esportivo | existe (cluster/telas) |
| Faixa horizontal | Régua com ponteiro de lado | Anos 60 americano | falta |
| Digital (tela atrás do volante) | Retângulo largo | Moderno | existe (cluster/telas) |
| Head-up | Projeção no para-brisa; caixa pequena sobre o painel | Moderno premium | falta |

---

## 3. Volante

| Época / tipo | Diâmetro | Fonte |
| --- | --- | --- |
| Anos 1920–50 | 406–508 mm (16–20 pol) | [Fordification](https://www.fordification.com/forum/viewtopic.php?t=52968) |
| Bel Air / Fairlane 1956 | 508 mm (20 pol) | idem |
| EUA anos 60 | 432 mm (17 pol; Falcon/F100) | idem |
| EUA 1971–77 | 419 mm (16,5 pol) | idem |
| EUA 1978–79 | 406 mm (manual) / 381 mm (direção assistida) | idem |
| Mustang 1965–83 → 1994–2004 | 394 mm (15,5 pol) → 381 mm (15 pol) | idem |
| Moderno | 350–395 mm; padrão 365–380 mm | [Yinggene, guia de tamanho](https://www.yinggene.com/help/size-guide) |
| Esportivo compacto / pista | 340–350 mm | idem |
| Alto desempenho (aro pequeno) | 292–330 mm (11,5–13 pol) | idem |
| F1 anos 50–60 | 350–400 mm | [Fanatec, evolução do volante F1](https://www.fanatec.com/eu/en/explorer/products/steering-wheel/evolution-of-f1-steering-wheels-from-1950-to-today/) |
| F1 anos 70–80 | 300–320 mm | idem |
| F1 anos 90 | 280–300 mm | idem |
| Referência do dossiê | 340–400 mm (360 hatch, 370 sedã, 380 SUV); aro de 25–34 mm; coluna a ~23° | [dossiê](../dossie-pesquisa.md) |

Evolução geral do volante: [TechShop Mag](https://www.techshopmag.com/a-brief-history-of-the-steering-wheel-power-steering/).

| Variante | Forma | Estado | Dificuldade |
| --- | --- | --- | --- |
| 3 raios esportivo | Aro grosso, três raios, almofada do airbag | existe (aro + raios afilados) | — |
| 4 raios | Cruz; clássico | falta | baixa |
| Vintage fino e grande (madeira) | Aro fino de 400–500 mm, raios de arame ou chapa | falta (planejado `vintage-wood`) | média |
| Fundo reto (flat-bottom) | Aro cortado embaixo | parcial (`steeringRim(..., flatBottom)` já existe) | baixa |
| Competição com botões | Aro pequeno, botões e mostrador no centro | falta | média |
| Yoke (meia-lua) | Sem a parte de cima do aro | falta (planejado `formula-yoke`) | média |

---

## 4. Console, câmbio e freio de mão

Não achei dimensões com fonte. Valores abaixo são inferência minha ou "sem fonte".

| Item | Variantes e forma | Dimensões | Onde aparece | Estado | Dificuldade |
| --- | --- | --- | --- | --- | --- |
| Console central | Corredor entre bancos; porta-copos, apoio de braço | Largura do túnel sem fonte | Quase todo carro | falta | média |
| Câmbio manual | Alavanca com bola; coifa de borracha | sem fonte | Esportivo, hatch | falta | baixa |
| Câmbio automático | Alavanca em "H" com seletor | sem fonte | Sedã, SUV | falta | baixa |
| Seletor rotativo | Botão giratório na base do console | sem fonte | Premium moderno | falta | baixa |
| Alavanca na coluna | Haste atrás do volante | sem fonte | Clássico americano, EV | falta | baixa |
| Freio de mão | Alavanca ao lado do câmbio (esportivo, drift) ou botão elétrico | sem fonte | Todos | falta | baixa |
| Piso plano de EV | Sem túnel; console flutuante ou nenhum | Piso plano (Ioniq 5, entre-eixos 3000) | EV | falta | baixa |
| Painéis de porta | Forro com apoio de braço, maçaneta, alto-falante, bolsa | sem fonte | Todo | parcial (kick panels) | média |
| Pedais | Três (manual) ou dois (automático); pé de apoio | Distância entre pedais 50–100 ([dossiê](../dossie-pesquisa.md)); AHP→BOF 203 mm (J4003) | Todo | falta | baixa |

---

## 5. Competição

| Item | Norma / dado | Dimensões | Fonte | Estado | Dificuldade |
| --- | --- | --- | --- | --- | --- |
| Gaiola (santantônio) | Aço carbono sem costura, seção circular, ≥ 350 N/mm². Barra principal e laterais: mínimo 45 × 2,5 ou 50 × 2,0. Demais barras: 38 × 2,5 ou 40 × 2,0 | Diâmetros e paredes ao lado | [FIA Anexo J art. 253 cap. 8](https://www.fia.com/sites/default/files/253_2020_chap_8_wmsc_2020.10.09.pdf), [FIA 253 (2016)](https://www.fia.com/sites/default/files/253_2016.pdf), [SportSeats4U](https://www.sportseats4u.co.uk/roll-cage-rules-explained/) | falta | média (varredura de tubos com dobras) |
| Arnês de 4/5/6 pontos | Fita de 50 ± 5 mm ou 75 ± 5 mm; ombro ≥ 70 mm sob carga (44 mm com protetor de pescoço); ângulo entre as fitas do ombro, vistas de cima, 10–25° (20–25° recomendado); 6 pontos comercial: ombro 75, abdominal 50 | Ao lado | [FIA 8853-2016](https://api.fia.com/sites/default/files/8853-2016_safety_harnesses_2.pdf), [FIA, guia de cintos](https://www.fia.com/sites/default/files/fia_standard_guidelines_-_safety_harnesses.pdf) | falta | média (fitas = faixas finas com fivela) |
| Extintor | sem fonte de dimensão | — | — | falta | baixa |
| Banco de competição | Ver seção 1 | — | — | falta | média |

---

## 6. Combustão × elétrico dentro da cabine

| Item | Combustão | Elétrico |
| --- | --- | --- |
| Túnel central | Existe (câmbio, cardã) | Não existe; piso plano |
| Câmbio | Alavanca, seletor ou paddle | Seletor na coluna ou no painel |
| Painel | Cluster + tela | Tela única ou duas |
| Painel de instrumentos atrás do volante | Quase sempre | Opcional |
| Ruído e vibração | Painéis de proteção | Menos |

---

## 7. Proporções ergonômicas (remete ao dossiê)

Já levantadas em [dossie-pesquisa.md](../dossie-pesquisa.md). Resumo para consulta:

| Medida | Valor | Fonte (no dossiê) |
| --- | --- | --- |
| H-point (H5) mediano | Esportivo 414; compacto 516; médio 528; perua 541; SUV compacto 699; picape média 846 mm | pesquisa anterior |
| H30 SAE J1100 | Classe A 127–405; Classe B 405–530 mm | SAE J1100 |
| Elipse do olho | 198 × 86 mm | SAE J941 |
| Espaço para as pernas | Frente 1016–1067; trás 914–991 mm | pesquisa anterior |
| AHP→BOF | 203 mm | SAE J4003 |
| Rádio DIN | 178 × 50 / 178 × 100 | ISO 10487 |

---

## 8. O que isso pede do gerador

### Parâmetros novos (propostos)

O módulo `cockpit` já está previsto no ROADMAP (Onda 6). Sugestão de entrada (inferência minha):

| Parâmetro | Valores | Observação |
| --- | --- | --- |
| `cockpit.steeringWheelShape` | `3-spokes-sport`, `4-spokes`, `flat-bottom`, `vintage-wood`, `competition`, `formula-yoke` | `type: 'part'`; já há 4 deles no ROADMAP |
| `cockpit.steeringWheelDiameterMm` | 280–508 | Padrão derivado da época |
| `cockpit.dashStyle` | `flat-metal-60s`, `plastic-80s`, `modern-floating`, `ev-minimal`, `competition` | `type: 'part'` |
| `cockpit.consoleStyle` | `tunnel-manual`, `tunnel-auto`, `rotary`, `column`, `floor-flat` | Relaciona-se a `powertrain.type` |
| `cockpit.shifter` | `manual-boot`, `auto-lever`, `rotary-dial`, `column-stalk`, `none` | |
| `cockpit.handbrake` | `lever`, `electric-button`, `none` | |
| `cockpit.harness` | `none`, `4-point`, `5-point`, `6-point` | Exige banco de competição |
| `cockpit.rollCage` | `none`, `half`, `full` | Gaiola por varredura de tubos |
| `seating.frontStyle` (extensão) | `competition-bucket`, `monocoque-seat` | Hoje só bucket/sport/bench |
| `seating.rearFold` | `none`, `split-60-40`, `bench-fold` | |

### O que o Manifold facilita (ADR-35)

| Peça | Operação |
| --- | --- |
| Concha de competição | Casco suavizado menos furos de cinto (subtração de retângulos) |
| Apoio de braço/console | União de caixa e aba, suavizada |
| Coifa do câmbio | Revolução (sem boolean) |
| Painel com recortes de saída de ar | Subtração de caixas finas |
| Gaiola | União de tubos varridos; sem boolean, mas uniões com Manifold |
| Arnês | Faixas finas e fivela; faixas = geometria simples |

### O que o LOD esconde

| LOD | Mostra | Omite |
| --- | --- | --- |
| Alto | Pedais, arnês, gaiola, console, grelhas | — |
| Médio | Bancos, painel, volante, console grosso | Pedais, fivelas, parafusos |
| Baixo | Silhueta de bancos e painel; nada embaixo do painel | Todo o interior se os vidros forem escuros; arnês, gaiola finos |

---

## 9. Lacunas desta parte

| Lacuna | Como tratar |
| --- | --- |
| Painel por época, instrumentos, head-up | Descrição de conhecimento geral; **sem fonte baixada**. Validar com fotos de referência |
| Dimensões de alavanca de câmbio, freio de mão, pedais, painéis de porta, extintor | **sem fonte** |
| Altura exata do túnel central | **sem fonte** |
