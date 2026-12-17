# Motor no cofre — aparência e empacotamento

> Parte 1 da pesquisa. Resumo e ordem de entrega estão no [README](README.md).
> A mecânica (cilindros, ordem de ignição, som) já está em [powertrain](../../vehicles/modules/powertrain.md). Aqui é só **forma, medida e lugar**.

## Resposta curta

- Um motor de passeio cabe, grosso modo, numa caixa de **0,55–0,85 m de comprimento × 0,55–0,75 m de largura × 0,55–0,75 m de altura** (sem acessórios grandes). Os números variam muito conforme o que se conta (com ou sem coletor, polias, turbo).
- A maior decisão visual é **transversal × longitudinal**. Hoje o VehicleCraft **não tem** esse parâmetro e o motor do cofre é um conjunto de caixas que ignora layout e nº de cilindros.
- Visto de cima, o que "vende" cada motor é: tampa de válvulas, coletor de admissão, caixa do filtro de ar, turbo/intercooler e a capa plástica. Quase tudo isso são sólidos fechados simples.

Legenda das colunas **Estado**: existe / parcial / falta. **Dificuldade** é para gerar proceduralmente (baixa, média, alta).

---

## 1. Dimensões externas por layout

Medidas de motor "pelado" variam 10–20% entre fontes. Cada linha mostra **a faixa encontrada**, a fonte e se é oficial. Onde não achei, está **sem fonte**.

| Layout (id no projeto) | Exemplo real | C × L × A (mm) | Fonte e confiança | Onde aparece |
| --- | --- | --- | --- | --- |
| `i3` | Toyota G16E (GR Yaris), kei turbo 660 cc | sem fonte | — | Hot-hatch, kei, city car |
| `i3` (estimativa) | 3 cilindros | comprimento do bloco ≈ 3 × espaçamento entre cilindros | (inferência minha); espaçamento de 88 mm do EA888 dá ≈ 264 mm de bloco, sem acessórios | — |
| `i4` | Honda K20 | 650 × 500 × 600 | Fonte de terceiros (loja); fraca. Deck 212 mm, furo×curso 86×86 mm ([Wikipedia](https://en.wikipedia.org/wiki/Honda_K_engine)); 125 kg sem câmbio | Compactos, sedãs, hatches, transversal |
| `i4` | VW EA888 | sem fonte de envelope | Deck 220 mm, espaçamento 88 mm, furo 82,5 × curso 92,8 mm. Bloco ≈ 4 × 88 = 352 mm (inferência minha) | Hatches e sedãs VW/Audi, transversal ou longitudinal |
| `i4` (corrida) | Audi RC8 2.0 TFSI / BMW P48 | 600 × 697 × 693 | [Wikipedia RC8](https://en.wikipedia.org/wiki/Audi_RC8_2.0_TFSI_engine), [Wikipedia P48](https://en.wikipedia.org/wiki/BMW_P48_Turbo_engine). Motor de corrida, não é referência de rua | DTM / IMSA |
| `i6` | Toyota 2JZ-GTE | 880 × 650 × 720 (terceiros) / 660 × 780 × 724 / 787 × 762 × 686 | Três fontes divergem: [enginetechspecs](https://enginetechspecs.com/toyota_2jz_gte_technical_data.html), [Speedway](https://www.speedwaymotors.com/the-toolbox/2jz-swap-guide-how-to-mockup-a-2jz-engine-mounts-and-turbo/145771), [Supra Forums](https://www.supraforums.com/threads/need-physical-dimensions-of-2jz.403696/). Use ≈ 790 × 700 × 720 como ordem de grandeza | Cupê esportivo, sedã RWD (Skyline, Opala), roadster |
| `i6` | BMW B58 | sem fonte de envelope | Furo×curso 82 × 94,6 mm | Sedãs e cupês BMW, longitudinal |
| `boxer-4` | Subaru FA20D | altura ≈ 508–559 (20–22 pol); demais sem fonte | [CarBuzz](https://carbuzz.com/subaru-toyota-fa20d-flat-four-engine-award-winning/), fonte de imprensa, aproximada | Cupê esportivo baixo (BRZ/86), AWD Subaru |
| `boxer-4` | VW Tipo 1 (Fusca), ar | sem fonte | Só cilindrada e furo×curso (75 × 64 mm) | Fusca, motor traseiro |
| `boxer-6` | Porsche 911 | sem fonte | — | Esportivo traseiro |
| `v6` | Toyota 2GR-FE (60°) | 665 × 740 × 695 | [enginetechspecs](https://enginetechspecs.com/toyota_2gr_fe_technical_data.html); fonte única | SUV/sedã médio, transversal (Camry, RAV4, Lexus RX) |
| `v6` (F1 híbrido) | PU 1,6 L | cilindrada 1600 cc, furo 80 mm, espaçamento 101 mm; **ângulo 90°** | [Regulamento FIA 2026 (PDF)](https://www.fia.com/sites/default/files/fia_2026_formula_1_technical_regulations_pu_-_issue_3_-_2023-06-20.pdf) | Monoposto |
| `v8-cross` / `v8-flat` | Chevrolet small-block 350 (carburado) | 762 × 660 × 711 (30 × 26 × 28 pol), 250–270 kg | [SS396](https://www.ss396.com/cars/engine-swaps-what-fits-in-your-ride/), [Speedway](https://www.speedwaymotors.com/the-toolbox/engines-that-fit-my-car-dimensions-for-common-engine-swaps/130014). Medida de fórum sem carburador: 32 × 21 × 24 pol ([GRM](https://grassrootsmotorsports.com/forum/grm/small-block-chevy-size-does-it-measure-up/131909/page1/)) | Muscle car, perua, pickup americana |
| `v8` | GM LS3 | ≈ 749 × 610 × 711 (29,5 × 24 × 28 pol) ou 730 × 629 × 718 | Duas fontes próximas: [SS396](https://www.ss396.com/cars/engine-swaps-what-fits-in-your-ride/), [Chevy Hardcore](https://www.chevyhardcore.com/features/ls3-vs-coyote-budget-shootout-coyote-dyno-results/). Espaçamento de furos 112 mm ([Wikipedia](https://en.wikipedia.org/wiki/GM_LS-based_small-block_engine)). Uma fonte de terceiros dá 760 mm de largura, que parece alta demais | Muscle moderno, esportivo |
| `v8` | Ford Coyote 5.0 | ≈ 660 × 711–737 × 686–737 | [LMR](https://lmr.com/products/what-is-a-coyote-swap), [Engine Labs](https://www.enginelabs.com/features/ford-vs-chevy-comparison-size-weight-and-hp-per-pound/). 5–7 cm mais curto e 10 cm mais largo que um LS3 (duplo comando) | Muscle moderno |
| `v8-flat` (corrida) | Cosworth DFV | 550 × 680 × 590, 159 kg seco | [Modatek](https://modatek.co.uk/cosworth-dfv-engine-birth/), [Engine Labs](https://www.enginelabs.com/news/hand-drawn-dominance-fords-dfv-engine-is-still-one-of-the-greatest/) | F1 anos 60/70, motor central, parte da estrutura |
| `v10` | Lamborghini/Audi V10 5.2 (90°) | sem fonte de envelope | Espaçamento 90 mm ([Wikipedia](https://en.wikipedia.org/wiki/Lamborghini_V10)). Cada banco ≈ 5 × 90 = 450 mm (inferência minha) | Superesportivo, motor central ou dianteiro-longitudinal |
| `v12` | Mercedes M120 (6,0 L) | ≈ 850 × 550–680 × 650–680, 239 kg seco | Fórum, não oficial: [MBWorld](https://mbworld.org/forums/s-class-w140/438322-m120-engine-dimensions.html), [PeachParts](http://www.peachparts.com/shopforum/mercedes-benz-performance-paddock/45048-v12-dimensions.html) | Sedã de luxo (S600), longitudinal |
| `v12` (corrida) | Isuzu V12 F1 (75°) | 690 × 580 × 495 | [Wikipedia](https://en.wikipedia.org/wiki/Isuzu_V12_F1_engine) | F1 |
| `rotary-2` | Mazda 13B | ≈ 508 (20 pol) de comprimento e altura, ≈ 406 (16 pol) de largura | [RX7Club](https://www.rx7club.com/general-rotary-tech-support-11/13b-engine-size-363933/), fórum; "tamanho de um bloco curto de small-block". 12A: 22 × 20 × 19 pol, câmbio 33 pol ([RX7Club](https://www.rx7club.com/general-rotary-tech-support-11/12a-13b-overall-gearbox-engine-dimensions-249460/)) | RX-7, Cosmo |
| Elétrico | Unidade traseira Tesla Model 3/Y (motor + inversor + redução) | ≈ 660–675 (no eixo) × 550–640 × 310–330, ≈ 80 kg | [DIY Electric Car](https://www.diyelectriccar.com/threads/model-3-rear-drive-unit-dimensions.207183/), [EVShop](https://evshop.eu/en/electric-motors/1522-tesla-model-3-drive-unit.html). Outra loja informa 762 × 660 × 610, que parece medida de embalagem | EV de uso urbano, eixo traseiro |

Leitura prática para o gerador (inferência minha, a partir da tabela):

| Classe | Caixa de partida (C × L × A, mm) | Observação |
| --- | --- | --- |
| Quatro em linha transversal | 450 × 650 × 600 (comprimento é a largura do carro) | Eixo do virabrequim vai de lado a lado |
| Seis em linha longitudinal | 800 × 650 × 700 | Mais comprido que largo |
| V6 transversal | 665 × 740 × 695 | Dado real (2GR-FE) |
| V8 longitudinal | 750 × 650 × 710 | Média SBC/LS/Coyote |
| V12 longitudinal | 850 × 650 × 670 | Estimativa de fórum |
| Boxer-4 / boxer-6 | largo e baixo: largura ≈ 750–900, altura ≈ 500–560 | Altura só do FA20D tem fonte; largura é inferência minha |
| Rotativo | 508 × 406 × 508 | Mais compacto do que um V8 |
| Unidade elétrica | 670 × 600 × 320 | Dado real (Tesla) |

---

## 2. O que se vê de cima (cofre aberto)

Descrição visual por **conhecimento geral**, sem fonte baixada. Serve para o modelador escolher formas.

| Elemento | Forma | Onde aparece | Estado | Dificuldade |
| --- | --- | --- | --- | --- |
| Tampa de válvulas | Caixa baixa e longa, com cantos arredondados e parafusos; uma por banco | Todo motor de combustão | falta (hoje existe uma caixa "cabeçote" genérica) | baixa |
| Coletor de admissão (plenum) | Caixa ou "tubo" sobre o motor, com tubos que descem a cada cilindro | i4, i6, V6, V8 modernos | falta | média |
| Corpos de borboleta individuais (ITB) | Fileira de trompetes cilíndricos, um por cilindro | Esportivo, corrida (DFV usa trompetes) | falta | baixa (repetição de cilindros) |
| Caixa do filtro de ar | Caixa plástica retangular, ligada por tubo ao coletor | Injeção moderna | falta | baixa |
| Filtro de ar redondo ("panela") | Cilindro baixo, cromado ou preto, sobre o carburador | Anos 60/70, carburado | falta | baixa |
| Turbo e intercooler | Caracol (volute) com tubos até um radiador de ar na frente; ou intercooler em cima do motor | Turbo (Skyline, GR Yaris) | falta | média (turbina do tipo caracol é revolução + espiral) |
| Compressor Roots | Caixa com rotores sobre o motor, às vezes saindo pelo capô | Muscle car, hot rod | falta | média |
| Capa plástica do motor | Placa preta lisa cobrindo cabeçote e coletor | Carros desde ~2000 | falta | baixa |
| Correia e polias | Anel de polias na frente do motor | Todos | falta | média |
| Alternador, compressor do ar-condicionado, bomba da direção | Cilindros presos ao bloco, ao lado da correia | Todos | parcial (2 caixas de acessório) | baixa |

### Acessórios e posições típicas (fonte geral)

Fontes: [Wikipedia, Powertrain layout](https://en.wikipedia.org/wiki/Powertrain_layout), [Makina Egitimi](https://www.makinaegitimi.com/en/whats-under-the-hood-engine-bay-guide/), [tese Clemson](https://open.clemson.edu/cgi/viewcontent.cgi?article=2183&context=all_theses). Repetem o essencial: **radiador na frente, bateria perto da frente num dos lados, reservatórios e caixa de fusíveis nas laterais.** O resto das posições é inferência minha.

| Item | Posição típica | Estado |
| --- | --- | --- |
| Radiador e ventoinha | Atrás da grade, plano vertical, largura ~80% do carro | falta |
| Bateria | Canto dianteiro do cofre, em um lado | falta |
| Reservatórios (líquido de arrefecimento, freio, limpador) | Cantos traseiros e laterais do cofre | falta |
| Caixa de fusíveis | Perto da bateria ou da coluna A | falta |
| Torres de amortecedor | Dois "montes" nas laterais, bem visíveis | falta (verificar com a carroceria) |
| Caixa de ar-condicionado/ventilação | Parede de fogo (firewall), lado do passageiro | falta |

---

## 3. Transversal × longitudinal

Fontes: [Wikipedia, Transverse engine](https://en.wikipedia.org/wiki/Transverse_engine), [Wikipedia, Longitudinal engine](https://en.wikipedia.org/wiki/Longitudinal_engine).

| Aspecto | Transversal | Longitudinal |
| --- | --- | --- |
| Eixo do virabrequim | Lado a lado do carro | Frente a trás |
| Quem usa | Tração dianteira comum; motor central (Miura 1965, MR2); Mini 1959; Fiat 128 | Tração traseira (padrão); AWD e FWD longitudinal são minoria (Audi, Saab, Toronado 1967, Honda Legend) |
| Cilindros que cabem | Entre os cubos das rodas dianteiras: em geral 2 a 5 em linha, V4, V6. V8 e i6 transversais são raros (Volvo S80, Lancia Thema 8.32). V12/V16 só no centro | Qualquer um, limitado pelo comprimento do cofre |
| Câmbio | Ao lado do motor, no mesmo eixo (transeixo). No Mini de 1959, dentro do cárter; no Fiat/Giacosa, ao lado | Atrás do motor, com cardã até o diferencial traseiro |
| Como preenche o cofre | Motor de um lado, câmbio do outro; sobra espaço à frente e atrás | Motor no meio; câmbio entra no túnel central do piso |
| Olhar de cima | Tampa de válvulas é uma barra horizontal (de lado a lado); coletor fica na frente ou atrás | Tampa de válvulas é uma barra de frente a trás; coletor no meio |

Efeito no modelo (inferência minha): o gerador precisa de **um eixo de montagem** (`transversal | longitudinal`), e o comprimento da caixa do motor passa a ser o eixo X (largura do carro) quando transversal. Na caixa base do projeto (`EngineBaySocket`), isso muda qual dimensão é comparada com a largura do cofre.

### Mapa dos presets atuais (do repositório)

| Preset | Layout atual | Montagem real provável (inferência minha) |
| --- | --- | --- |
| `fusca` | `boxer-4` traseiro | Longitudinal, atrás do eixo |
| `opala` | `i6` | Longitudinal |
| `hot-hatch` | `i3` | Transversal (GR Yaris é transversal) |
| `tuner-rx7` | `rotary-2` | Longitudinal, motor dianteiro-central |
| `skyline-r34` | `i6` | Longitudinal |
| `conversivel-roadster` | `i6` | Longitudinal |
| `cupe-classico`, `perua` | `v8-cross-plane` | Longitudinal |
| `suv-urbano` | `i3` | Transversal |
| `formula-1` | `v6`, `enginePosition` central | Longitudinal, atrás do piloto. **Atenção:** os dados do projeto usam V6 de 60°; o regulamento FIA 2026 diz 90° para a unidade de potência de 1,6 L. Vale revisar `bankAngleDegrees` desse preset |
| `eletrico-urbano` | `i4` oculto | Unidade elétrica no eixo (ver seção 5) |

---

## 4. Por tipo de carro e por época

Descrição geral (sem fonte baixada), para escolher a "cara" do cofre.

| Tipo de carro | Montagem | Cofre visto de cima | Estado | Dificuldade |
| --- | --- | --- | --- | --- |
| Hatch FWD | i3/i4 transversal | Motor de um lado, câmbio do outro; bateria e caixa de ar bem à vista; pouco espaço livre | falta | média |
| Sedã RWD | i4/i6/V6/V8 longitudinal | Motor no centro, espaço lateral; ventoinha e correia visíveis | falta | média |
| Esportivo de motor central | V6/V8/boxer atrás da cabine | Cofre traseiro com tampa; motor "mostrado" por vidro ou grade | falta | alta (precisa de socket traseiro) |
| Muscle car | V8 longitudinal grande | Motor enche o cofre; filtro "panela" ou compressor pelo capô | falta | média |
| Pickup | i4/V6/V8 longitudinal | Cofre alto e largo; motor mais elevado | falta | média |
| SUV | i3/i4/V6 transversal (urbano) ou longitudinal (4x4) | Cofre alto; plástico cobrindo quase tudo | falta | média |
| Kei car | Até 660 cc, 3 cilindros comum; carro ≤ 3,4 × 1,48 m ([Wikipedia](https://en.wikipedia.org/wiki/Kei_car)) | Motor minúsculo; cofre curto ou motor sob o assento | falta | baixa |
| Monoposto / F1 | V6/V8/V10 atrás do piloto | Sem cofre dianteiro; motor aparece só entre as rodas traseiras | falta | alta |

| Época | O que muda visualmente | Estado |
| --- | --- | --- |
| Anos 60/70 | Carburador com filtro redondo, tampas cromadas, muito espaço, fiação à vista, sem capa | falta |
| Anos 80/90 | Injeção; plenum de plástico preto, tubos de borracha, caixa de ar | falta |
| Moderno (2000+) | Capa plástica lisa cobrindo tudo, poucos tubos à vista, turbo escondido | falta |

---

## 5. Elétrico

| Item | Forma e lugar | Dimensão | Fonte | Estado |
| --- | --- | --- | --- | --- |
| Motor + inversor + redução | Bloco compacto no eixo, de lado a lado | ≈ 670 × 600 × 320 mm (Tesla) | Ver tabela da seção 1 | parcial (hoje: caixa de motor + inversor + 2 cabos laranja) |
| Bateria de piso | Placa plana sob a cabine, sem túnel | Model S: ≈ 2740 × 1520 × 100 mm (cálculo a partir de "9 × 5 pés × 4 pol", aproximado); módulos 688 × 300 × 79 mm | [Green Car Reports](https://www.greencarreports.com/news/1088380_how-tesla-may-beef-up-its-model-s-battery-protection-system), [LinkedIn (análise do 18650)](https://www.linkedin.com/pulse/tesla-18650-battery-design-analysis-blice-hu) | falta (ver [parte-de-baixo](parte-de-baixo.md)) |
| Frunk (porta-malas dianteiro) | Cofre vazio com tampa plástica; reservatórios e módulos pequenos | Rivian R1T ≈ 311–330 L; R1S 11,1 pés³; R2 ≈ 146 L ([R1T](https://en.wikipedia.org/wiki/Rivian_R1T), [R2](https://en.wikipedia.org/wiki/Rivian_R2)) | Wikipedia | falta |
| Cabos de alta tensão | Laranja, à vista | sem fonte de diâmetro | — | parcial |

---

## 6. O que isso pede do gerador

### Parâmetros novos (propostos)

| Parâmetro | Valores | Observação |
| --- | --- | --- |
| `powertrain.engineMounting` | `transversal`, `longitudinal` | **Não existe hoje.** Padrão derivado de `drivenAxles` e do preset |
| `powertrain.engineBayStyle` | `dressed` (capa plástica), `exposed` (peças à vista), `carbureted` | Controla a "época" visual |
| `powertrain.intake` | `plenum`, `individual-throttle-bodies`, `carburetor-pan`, `roots-blower` | `type: 'part'`, cartões com miniatura |
| `powertrain.forcedInduction` | `none`, `turbo`, `supercharger` | Ligar a `intercoolerPosition`, se for criado |
| `powertrain.bayDressing` | `battery`, `reservoirs`, `fuseBox`, `radiator` ligados/desligados | Para o LOD baixo omitir |

Todas devem ser comandos do registro (`src/agent/commands.ts`), cada um com teste de sucesso e de erro.

### O que fica mais fácil com Manifold

Segundo o [ADR-35](../../decisoes/adr-35-geometria-solida-manifold.md), partes sólidas fechadas novas usam Manifold (um bloco leva ~12–15 ms; ~22–27 ms com suavização). Candidatos neste tema (inferência minha):

| Peça | Operação | Observação |
| --- | --- | --- |
| Bloco e cabeçote | União de caixas com chanfro, depois `refine` | Dá o contorno de bloco real |
| Tampa de válvulas | Caixa menos furos de parafuso | Subtração |
| Coletor de admissão | União de plenum + N tubos curvos | N = cilindros do layout |
| Carcaça de turbo | Revolução + espiral (volute) | Revolução = sem boolean; a união com o tubo é |
| Radiador | Caixa com cortes finos | Opcional, só LOD alto |
| Capa plástica | Placa menos recortes do coletor | Subtração |

### O que o LOD esconde

| LOD | Mostra | Omite |
| --- | --- | --- |
| Alto | Tudo acima, com correia, polias, parafusos | — |
| Médio | Bloco, cabeçotes, tampas, coletor, radiador, bateria | Parafusos, correia detalhada, cabos finos |
| Baixo | Uma ou duas caixas escuras (motor e radiador) | Todo o resto. Se o capô está fechado, nada |

O ADR-35 já prevê esconder por **omissão** de partes na regeneração do LOD; o cofre fechado não precisa gerar o motor em LOD baixo.

---

## 7. Lacunas desta parte

| Lacuna | Como tratar |
| --- | --- |
| Dimensões de motor de i3, boxer-6, V10, Fusca | **sem fonte**; usar a regra "comprimento = N × espaçamento" como inferência até achar ficha |
| Largura real do boxer-4 | sem fonte além da altura do FA20D |
| Posição exata de acessórios por carro | Só há generalidades (seção 2); validar contra fotos antes de fixar |
| Diâmetro de cabos de alta tensão | sem fonte |
