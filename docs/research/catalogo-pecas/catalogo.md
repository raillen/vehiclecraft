# Catálogo VehicleCraft — Peças, Carrocerias e Interiores

Cópia em texto de `catalogo_pecas.html` (pesquisa de 2026-12-05), gerada a partir dos dados embutidos na página. As fotos ficam em `img/` **só para referência local** (material de terceiros, fora do Git).

[Índice desta pasta](README.md) · [Análise](ANALISE.md) · [Matriz](MATRIZ.md)

## 1 · Carrocerias

### C01 — Sedan notchback europeu

- **Tipo:** Sedan notchback · **Região/estilo:** Europeu · **Época:** 1960s
- **Exemplo real:** Mercedes-Benz 220 SEb (W111 “Fintail”), 1961

Sedan 4 portas, 5 lugares, três volumes bem definidos (capô / habitáculo / porta-malas com tampa própria), colunas C inclinadas e as famosas “rabetas” (tailfins) discretas na traseira. Foi o primeiro Mercedes de série com zonas de deformação. Motor 2.2 seis em linha, 120 cv.

**Características/dimensões:** 4.875 × 1.795 × 1.510 mm · entre-eixos 2.750 mm (Carfolio, carroceria sedan — outras bases listam 4.880 × 1.845 × 1.445 mm, que correspondem ao coupé/cabriolet)

**Imagem:** [C01-sedan-notchback-europeu.jpg](img/C01-sedan-notchback-europeu.jpg) — Mercedes-Benz 220 SEb (W111) 1961 — traseira 3/4 com as “rabetas” discretas. (Foto: ClassicCars.com — anúncio do vendedor)

- Viabilidade: Alta · Complexidade: Média · Prioridade: P0
- Reutiliza: car.bodyStyle=sedan · car.deckLengthMeters · car.windshieldRakeDegrees · dimensões contínuas (comprimento/largura/altura/entre-eixos)
- Parâmetros propostos: car.sideProfileId (perfil por spline) · car.rearAngleDegrees contínuo
- Nota: O sedan notchback já é gerável hoje; a spline de perfil (P0-1) é o que separa o notchback de verdade do fastback — hoje eles diferem por um único ângulo de tabela.
- Fontes de texto: https://www.carfolio.com/mercedes-benz-220-seb-automatic-248897 · https://en.wikipedia.org/wiki/Mercedes-Benz_W111

### C02 — Sedan fastback / liftback premium

- **Tipo:** Sedan fastback (liftback) · **Região/estilo:** Europeu · **Época:** 2010s
- **Exemplo real:** Audi A7 Sportback (C8), 2018

Grande coupé de 5 portas (4 laterais + tampa traseira inteiriça com o vidro), teto que desce em curva contínua até a traseira curta, sem degrau de porta-malas. Silhueta de coupé com a praticidade de um hatch grande. 5 lugares.

**Características/dimensões:** 4.969 × 1.908 × 1.422 mm · entre-eixos 2.926 mm (Audi MediaCenter, oficial)

**Imagem:** [C02-sedan-fastback-liftback-premium.jpg](img/C02-sedan-fastback-liftback-premium.jpg) — Audi A7 Sportback 2018 — 3/4 dianteira, foto promocional. (Foto: Conceptcarz.com)

- Viabilidade: Média · Complexidade: Alta · Prioridade: P0
- Reutiliza: car.bodyStyle=sedan + car.rearShape=sloped · car.deckLengthMeters · car.doorCount=5
- Parâmetros propostos: car.deckStyle (notchback/liftback/fastback) · car.sideProfileId · car.rearAngleDegrees
- Nota: Hoje o fastback “emerge” de rearShape+deckLength, sem distinção liftback × notchback; a curva contínua do teto é exatamente o que a parábola atual não reproduz — depende da spline (P0-1).
- Fontes de texto: https://www.audi-mediacenter.com/en/the-new-audi-a7-sportback-progressive-in-design-and-technology-9831/download · https://www.auto-data.net/en/audi-a7-sportback-c8-generation-4816

### C03 — Sedan liftback

- **Tipo:** Liftback · **Região/estilo:** Europeu · **Época:** 2010s
- **Exemplo real:** Škoda Octavia III Liftback, 2013

5 portas com silhueta de sedan três volumes, mas a tampa traseira inclui o vidro e abre inteira, como um hatch, dando acesso total ao porta-malas. Compromisso entre sedan e hatch: proporções de sedan, praticidade de hatch. 5 lugares.

**Características/dimensões:** 4.659 × 1.814 × 1.461 mm · entre-eixos 2.686 mm (Autogram)

**Imagem:** [C03-sedan-liftback.jpg](img/C03-sedan-liftback.jpg) — Škoda Octavia III Liftback — traseira 3/4; a tampa abre com o vidro. (Foto: Autozine — busca de imagens, 2026-12-05; página-fonte: https://autozine.org/Archive/Skoda/old/Octavia_2013.html)

- Viabilidade: Média · Complexidade: Média · Prioridade: P2
- Reutiliza: car.bodyStyle=sedan · car.doorCount=5 · car.rearShape
- Parâmetros propostos: car.deckStyle=liftback (tampa com vidro como painel móvel próprio)
- Nota: Visualmente é um sedan; a diferença é funcional (a tampa leva o vidro junto). No gerador, exige tratar a tampa traseira como painel com furo de vidro — extensão do sistema de painéis existente.
- Fontes de texto: https://autogram.md/en/specs/skoda/octavia/skoda-octavia-iii-liftbek/1-0-amt-115-l-s-peredniy-10152 · https://en.wikipedia.org/wiki/%C5%A0koda_Octavia

### C04 — Hatch 3 portas (hot hatch)

- **Tipo:** Hatch 3 portas · **Região/estilo:** Europeu · **Época:** 1970s
- **Exemplo real:** Volkswagen Golf GTI Mk1 (Tipo 17), 1976

Hatch compacto de 3 portas (2 laterais + tampa traseira), teto curto, traseira vertical e porta-malas integrado ao habitáculo. O GTI criou o “hot hatch”: carro pequeno e leve com motor 1.6 injetado de 110 cv. 5 lugares.

**Características/dimensões:** 3.705 × 1.610 × 1.395 mm · entre-eixos 2.400 mm (Wikipedia, lançamento — há variação por ano/mercado: 3.815 mm posterior; EUA 3.945 mm)

**Imagem:** [C04-hatch-3-portas-hot-hatch.jpg](img/C04-hatch-3-portas-hot-hatch.jpg) — Volkswagen Golf GTI Mk1 1976 — traseira 3/4. (Foto: MotorTrend)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P0
- Reutiliza: car.bodyStyle=hatch · car.doorCount=3 · car.rearShape=upright/kammback · wheels.* (aro por era)
- Parâmetros propostos: car.archClearanceMm por classe · validador de proporções WB/L por segmento
- Nota: É o arquétipo mais bem ancorado do projeto (preset Golf com WB/L real de 61,6%). Atenção: a banda de sorteio do hatch (62–67%) exclui o próprio Golf — corrigir para 0,58–0,67 é P0 barato.
- Fontes de texto: https://en.wikipedia.org/wiki/Volkswagen_Golf_Mk1 · https://auto-db.com/en/vehicles/8796/volkswagen-golf-i-3-door-1-6-gti-110hp

### C05 — Hatch 5 portas

- **Tipo:** Hatch 5 portas · **Região/estilo:** Europeu · **Época:** 2010s
- **Exemplo real:** Volkswagen Golf VII 1.2 TSI 5 portas, 2012

Hatch compacto de 5 portas (4 laterais + tampa traseira), teto curto e traseira vertical, porta-malas integrado. Em relação ao 3 portas, as portas traseiras facilitam o acesso ao banco traseiro sem mudar as proporções básicas. 5 lugares. Plataforma MQB.

**Características/dimensões:** 4.255 × 1.799 × 1.452 mm · entre-eixos 2.637 mm (Cars-Directory; Wikipedia dá faixas 4.255–4.280 × 1.791–1.799 × 1.435–1.514 mm, entre-eixos 2.631–2.637 mm)

**Imagem:** [C05-hatch-5-portas.jpg](img/C05-hatch-5-portas.jpg) — Volkswagen Golf Mk7 5 portas — foto de anúncio. (Foto: Friday-Ad — busca de imagens, 2026-12-05)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P0
- Reutiliza: car.bodyStyle=hatch · car.doorCount=5 · dimensões contínuas
- Parâmetros propostos: — (nenhum parâmetro novo necessário)
- Nota: Totalmente coberto pelo schema atual: é o hatch do preset Golf. Serve como referência de calibração das bandas de proporção por segmento.
- Fontes de texto: https://en.wikipedia.org/wiki/Volkswagen_Golf_Mk7 · https://www.cars-directory.net/car-specs/volkswagen/golf/golf-vii-1825/1.2-tsi-105-hp-dsg-8401/

### C06 — Coupé americano (hardtop)

- **Tipo:** Coupé · **Região/estilo:** Americano · **Época:** 1960s
- **Exemplo real:** Ford Mustang Hardtop (1ª geração), 1965

Coupé 2 portas, 2+2 lugares, capô longo, teto baixo e traseira curta — a fórmula do “pony car”. Teto rígido sem coluna B aparente (hardtop). Uso esportivo/lazer.

**Características/dimensões:** 4.613 × 1.732 × 1.298 mm · entre-eixos 2.743 mm (Carfolio)

**Imagem:** [C06-coupe-americano-hardtop.jpg](img/C06-coupe-americano-hardtop.jpg) — Ford Mustang Hardtop 1965 — coupé laranja de anúncio. (Foto: ClassicCarDB — busca de imagens, 2026-12-05; página-fonte: https://classiccardb.com/ford/632983-1965-ford-mustang-factory-d-code-42834-miles-orange-coupe-289ci-factory-d-code-v.html)

- Viabilidade: Média · Complexidade: Média · Prioridade: P2
- Reutiliza: car.bodyStyle=sedan + car.doorCount=2 · car.dashToAxleMeters (capô longo) · car.deckLengthMeters curto
- Parâmetros propostos: car.bodyStyle += coupé (ou car.deckStyle) · car.era += sixties
- Nota: Não existe bodyStyle coupé: hoje ele é simulado com sedan de 2 portas. O capô longo pede dashToAxle alto — o único proxy de layout FR existente.
- Fontes de texto: https://www.carfolio.com/ford-mustang-hardtop-680185 · https://en.wikipedia.org/wiki/Ford_Mustang_(first_generation)

### C07 — Perua / estate (station wagon)

- **Tipo:** Perua / estate · **Região/estilo:** Europeu · **Época:** 1970s
- **Exemplo real:** Volvo 245 DL (Série 200), 1975

Perua 5 portas, teto prolongado até a traseira vertical, porta-malas enorme integrado (41 ft³ / ~1,2 m³ com bancos em uso, segundo a Wikipedia), laterais retas em “caixa” — o arquétipo da perua familiar segura e durável. 5 lugares. A foto mostra um 240 Torslanda 1993, mesma carroceria da Série 200.

**Características/dimensões:** 4.823–4.844 × 1.709–1.720 × 1.430–1.460 mm · entre-eixos 2.649 mm (Wikipedia, Série 200; Europa 1975–1980: 4.890 mm de comprimento)

**Imagem:** [C07-perua-estate-station-wagon.jpg](img/C07-perua-estate-station-wagon.jpg) — Volvo 240 Torslanda estate 1993 — mesma carroceria da Série 200 (o 245 DL de 1975 é o exemplo da entrada). (Foto: Car and Classic)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P1
- Reutiliza: car.bodyStyle=wagon · car.rearShape=upright · car.roofRails · car.doorCount=5
- Parâmetros propostos: car.cPillarInsetMeters (hoje literal 0,13 m para wagon/SUV em body.ts)
- Nota: A perua já é um dos 5 bodyStyles. O teto prolongado e a traseira vertical saem do loft atual; o refinamento é expor o inset do pilar C como parâmetro.
- Fontes de texto: https://en.wikipedia.org/wiki/Volvo_200_series

### C08 — SUV compacto (monobloco)

- **Tipo:** SUV · **Região/estilo:** Americano · **Época:** 1980s
- **Exemplo real:** Jeep Cherokee (XJ), 1984

SUV 4 portas (também houve 2 portas), carroceria monobloco — inovação para um Jeep da época —, alto, com grade de sete fendas, para-lamas retos e grande vão livre. Uso misto cidade/trilha; o XJ definiu o SUV compacto moderno. 5 lugares, 4x4 opcional.

**Características/dimensões:** 4.199 × 1.791 × 1.608–1.610 mm · entre-eixos 2.576 mm (Wikipedia, 1987–1990; largura 1.720 mm em 1994–1996)

**Imagem:** [C08-suv-compacto-monobloco.jpg](img/C08-suv-compacto-monobloco.jpg) — Jeep Cherokee XJ vermelho — 3/4 dianteira. (Foto: Classic Trader — anúncio (busca de imagens, 2026-12-05))

- Viabilidade: Alta · Complexidade: Média · Prioridade: P1
- Reutiliza: car.bodyStyle=suv · car.groundClearanceMeters · car.cladding · car.grilleStyle (aproxima as 7 fendas via slot)
- Parâmetros propostos: car.frameType (unibody × ladder) · car.archClearanceMm por classe (SUV 40–60+ mm)
- Nota: O XJ é monobloco — sem frameType, o gerador não distingue SUV de chassi de SUV monobloco, e o vão livre máximo do schema (0,27 m) já fica abaixo de picapes reais.
- Fontes de texto: https://en.wikipedia.org/wiki/Jeep_Cherokee_(XJ) · https://www.motortrend.com/features/2026-jeep-cherokee-vs-xj-classic-comparison

### C09 — Crossover

- **Tipo:** Crossover · **Região/estilo:** Europeu / Japonês · **Época:** 2000s
- **Exemplo real:** Nissan Qashqai (J10, 1ª geração), 2006

5 portas, altura de SUV mas tamanho e base de hatch do segmento C; posição de dirigir elevada, sem chassi de longarinas. O Qashqai praticamente criou o segmento crossover compacto na Europa. 5 lugares.

**Características/dimensões:** 4.315 × 1.785 × 1.605 mm · entre-eixos 2.630 mm (Wikipedia)

**Imagem:** [C09-crossover.jpg](img/C09-crossover.jpg) — Nissan Qashqai 1ª geração — foto oficial. (Foto: Nissan Newsroom Suíça — busca de imagens, 2026-12-05; página-fonte: https://switzerland.nissannews.com/de-CH/channels/qashqai)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P1
- Reutiliza: car.bodyStyle=suv com altura/vão reduzidos · seating via H-point de SUV subcompacto (mediana 653 mm, PHASE2)
- Parâmetros propostos: seating.hPointHeightMm (derivado da classe)
- Nota: O crossover é um SUV baixo sobre base de hatch — sai dos parâmetros atuais. O que o define por dentro é o H-point elevado, hoje ausente (gap crítico G7).
- Fontes de texto: https://en.wikipedia.org/wiki/Nissan_Qashqai_(first_generation)

### C10 — Picape cabine simples

- **Tipo:** Picape cabine simples · **Região/estilo:** Americano · **Época:** 1950s
- **Exemplo real:** Ford F-100 (2ª geração, F-Series), 1956

Picape 2 portas, cabine para 2–3 pessoas em banco inteiriço, caçamba aberta de 6,5 pés (78 pol. / 1,98 m) atrás da cabine, capô alto e para-lamas destacados. Uso de trabalho. Tração traseira.

**Características/dimensões:** 4.804 × 1.811 × 1.913 mm · entre-eixos 2.794 mm (Auto-DB / Wikipedia — largura diverge: 1.922 mm com espelhos/para-lamas em outras fontes)

**Imagem:** [C10-picape-cabine-simples.jpg](img/C10-picape-cabine-simples.jpg) — Ford F-100 1956 — picape clássica azul. (Foto: MotorTrend — busca de imagens, 2026-12-05; página-fonte: https://www.motortrend.com/news/fine-1956-ford-f-100s-10-of-our-favorite-final-year-effies/photos)

- Viabilidade: Média · Complexidade: Média · Prioridade: P2
- Reutiliza: car.bodyStyle=pickup · seating.frontStyle=bench · car.era (sem era 1950s — usa a mais próxima)
- Parâmetros propostos: car.cabType / car.bedLengthMeters / car.bedStyle · car.era += fifties
- Nota: A picape existe como bodyStyle, mas cabine/caçamba não são parametrizadas: o comprimento da caçamba é derivado, não uma escolha. A era 1950s também não existe no enum de eras.
- Fontes de texto: https://en.wikipedia.org/wiki/Ford_F-Series_(second_generation) · https://auto-db.com/en/vehicles/40396/ford-f-series-f-100-ii-3-6-223-six-133hp-automatic

### C11 — Picape cabine dupla

- **Tipo:** Picape cabine dupla · **Região/estilo:** Japonês / global · **Época:** 2000s
- **Exemplo real:** Toyota Hilux Double Cab (7ª geração), 2005

Picape 4 portas, cabine dupla com duas fileiras de bancos (5 lugares), caçamba mais curta que a da cabine simples, chassi de longarinas, 4x4. Uso misto trabalho/família — o padrão da picape média moderna.

**Características/dimensões:** 5.255 × 1.835 × 1.810 mm · entre-eixos 3.085 mm (Toyota UK, oficial, Double Cab 4WD — a variante HL2 tem 5.130 mm)

**Imagem:** [C11-picape-cabine-dupla.jpg](img/C11-picape-cabine-dupla.jpg) — Toyota Hilux Double Cab 2005 — traseira 3/4. (Foto: CarsWP — busca de imagens, 2026-12-05; página-fonte: https://www.carswp.com/toyota-hilux-double-cab-2005-08-pictures-197037/p2)

- Viabilidade: Média · Complexidade: Média · Prioridade: P2
- Reutiliza: car.bodyStyle=pickup · car.doorCount=4 · seating.* (2 fileiras implícitas)
- Parâmetros propostos: car.cabType=crew · car.bedLengthMeters (âncora: caçamba interna real de 1.525 mm) · alargar vão livre até ≥0,30 m
- Nota: Caso-limite do schema: o vão livre real da Hilux (0,293 m) excede o máximo atual de 0,27 m — ou o range alarga, ou o site não pode prometer picape média fiel.
- Fontes de texto: https://media.toyota.co.uk/bigger-and-better-the-toyota-hilux-moves-one-size-up/ · https://www.redbook.com.au/cars/details/2005-toyota-hilux-sr5-auto-4x4-my05-dual-cab/SPOT-ITM-277882/

### C12 — Minivan / MPV (monovolume)

- **Tipo:** Minivan / MPV · **Região/estilo:** Europeu · **Época:** 1980s
- **Exemplo real:** Renault Espace I (J11), 1984

Monovolume 5 portas, um só volume (capô curto e baixo, sem destaque), teto alto e plano, piso plano, 5–7 lugares em bancos removíveis. Uso familiar. A Espace I inaugurou o segmento MPV na Europa.

**Características/dimensões:** 4.250 × 1.777 × 1.660 mm · entre-eixos 2.580 mm (Carfolio, 2.0 GTS 1984 — algumas bases listam entre-eixos 2.670 mm em versões diesel)

**Imagem:** [C12-minivan-mpv-monovolume.jpg](img/C12-minivan-mpv-monovolume.jpg) — Renault Espace I — o monovolume original de 1984. (Foto: Moniteur Automobile — busca de imagens, 2026-12-05; página-fonte: https://www.moniteurautomobile.be/actu-auto/nostalgie/top-5-monospaces-qui-ont-marque-histoire.html)

- Viabilidade: Baixa · Complexidade: Alta · Prioridade: P2
- Reutiliza: car.bodyStyle=suv (aproximação atual) · car.doorCount=5 · seating.rowCount (proposto)
- Parâmetros propostos: car.bodyStyle += minivan · seating.rowCount=3 · seating.hPointHeightMm (mediana minivan 757 mm)
- Nota: Não há bodyStyle minivan: o monovolume de um volume só conflita com a parábola de teto + nariz destacado do loft atual. Exige perfil próprio (spline) e 3ª fileira parametrizada.
- Fontes de texto: https://www.carfolio.com/renault-espace-2000-gts-116446 · https://www.auto-data.net/en/renault-espace-i-j11-13-generation-2144

### C13 — Conversível / cabriolet

- **Tipo:** Conversível · **Região/estilo:** Americano · **Época:** 1960s
- **Exemplo real:** Ford Mustang Convertible (1ª geração), 1965

Versão de capota de lona rebatível do Mustang: sem teto fixo, a capota de tecido se recolhe atrás do banco traseiro. Mesma base do Hardtop (entrada C06), com altura ligeiramente maior por causa da capota. 2+2 lugares.

**Características/dimensões:** 4.613 × 1.732 × 1.311 mm · entre-eixos 2.743 mm (base Carfolio do Hardtop; altura do conversível por tabela comparativa)

**Imagem:** [C13-conversivel-cabriolet.jpg](img/C13-conversivel-cabriolet.jpg) — Ford Mustang Convertible 1965 — foto de leilão. (Foto: RM Sotheby's — busca de imagens, 2026-12-05; página-fonte: https://rmsothebys.com/auctions/am14/lots/r105-1965-ford-mustang-convertible/)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P1
- Reutiliza: car.roofType=convertible-soft / convertible-open · car.bodyStyle subjacente
- Parâmetros propostos: — (nenhum parâmetro novo necessário)
- Nota: O conversível já é tratado como tipo de teto, não como família — decisão correta do schema atual e cobre esta entrada por completo.
- Fontes de texto: https://www.carfolio.com/ford-mustang-hardtop-680185 · https://www.cjponyparts.com/resources/1965-mustang-history

### C14 — Roadster

- **Tipo:** Roadster · **Região/estilo:** Japonês · **Época:** 1980s–90s
- **Exemplo real:** Mazda MX-5 Miata (NA, 1ª geração), 1989

Roadster 2 lugares, capota de lona manual, faróis escamoteáveis, motor dianteiro e tração traseira, peso ~940 kg. O roadster acessível que reviveu o segmento. Foco total em prazer de dirigir.

**Características/dimensões:** 3.950 × 1.675 × 1.230 mm · entre-eixos 2.265 mm (Wikipedia; Carfolio: altura 1.225 mm)

**Imagem:** [C14-roadster.jpg](img/C14-roadster.jpg) — Mazda MX-5 NA vermelho — faróis pop-up abertos. (Foto: MotorsportReg — busca de imagens, 2026-12-05)

- Viabilidade: Média · Complexidade: Média · Prioridade: P2
- Reutiliza: car.roofType=convertible-soft · lights.headlampShape=popup · car.doorCount=2
- Parâmetros propostos: car.bodyStyle += roadster · car.drivetrainLayout=FR
- Nota: Hoje o roadster é “um teto de sedã sobre outra carroceria”: falta a família própria (cabine recuada, deck longo) e o layout FR — o pop-up, ao menos, já existe como forma de farol.
- Fontes de texto: https://en.wikipedia.org/wiki/Mazda_MX-5_(NA) · https://www.carfolio.com/mazda-mx-5-miata-31229

### C15 — Shooting brake

- **Tipo:** Shooting brake · **Região/estilo:** Europeu · **Época:** 1970s
- **Exemplo real:** Volvo 1800ES, 1972

Coupé esportivo 2+2 transformado em perua de 3 portas (2 laterais + tampa traseira de vidro inteiriço sem moldura), teto prolongado até a traseira vertical. Nasceu para carregar equipamento de caça/golfe — o shooting brake clássico: esportivo + carga. Motor 2.0 injetado, 124–135 cv. Apresentado em 1971; produção 1972–1973.

**Características/dimensões:** 4.380 × 1.700 × 1.280 mm · entre-eixos 2.450 mm (Volvo Cars Heritage / Wikipedia; comprimento varia 4.350–4.400 mm)

**Imagem:** [C15-shooting-brake.jpg](img/C15-shooting-brake.jpg) — Volvo 1800ES — a perua esportiva de 3 portas. (Foto: Sell My Volvo — busca de imagens, 2026-12-05; página-fonte: http://sellmyvolvo.com/)

- Viabilidade: Média · Complexidade: Média · Prioridade: P2
- Reutiliza: car.bodyStyle=wagon + car.doorCount=3 · car.rearShape=upright
- Parâmetros propostos: car.sideProfileId (perfil coupé + teto de perua) · glazing.frameStyle (vidro traseiro sem moldura)
- Nota: É um híbrido coupé/perua que nenhum bodyStyle atual nomeia; a silhueta sai por aproximação, mas o vidro traseiro inteiriço sem moldura pede tratamento próprio no glazing.
- Fontes de texto: https://en.wikipedia.org/wiki/Volvo_1800ES · https://www.volvocars.com/us/cars/legacy-models/1800-es/

### C16 — Limusine

- **Tipo:** Limusine · **Região/estilo:** Russo / Soviético · **Época:** 1980s
- **Exemplo real:** ZIL-41047, 1985

Limusine oficial da elite soviética/russa: 4 portas, 7 lugares, entre-eixos de 3.880 mm (mais de 1 m além de um sedan comum), capô longíssimo e traseira formal. V8 7,7 L, 315 cv, 3.400 kg. Uso cerimonial/governo. Produção 1985–2002, 234 unidades.

**Características/dimensões:** 6.339 × 2.086 × 1.500 mm · entre-eixos 3.880 mm (Wikipedia — outras bases: 6.330 mm de comprimento)

**Imagem:** [C16-limusine.jpg](img/C16-limusine.jpg) — ZIL-41047 — a limusine oficial soviética. (Foto: Anodkatod — busca de imagens, 2026-12-05; página-fonte: https://anodkatod.ru/z/sh/l/)

- Viabilidade: Baixa · Complexidade: Média · Prioridade: P2
- Reutiliza: car.bodyStyle=sedan (forma) — mas fora de todos os ranges
- Parâmetros propostos: alargar ranges do schema (comprimento até ~6,4 m, entre-eixos até ~3,9 m, largura até ~2,1 m) · seating.rowCount
- Nota: Caso-limite extremo: o ZIL excede comprimento (máx. 5,20 m), largura (1,92 m) e entre-eixos (3,20 m) do schema. Sem alargar ranges — decisão de escopo — a limusine fica de fora por design.
- Fontes de texto: https://en.wikipedia.org/wiki/ZIL-41047 · https://www.auto-data.net/en/zil-41047-generation-3109

### C17 — Microcarro (“bubble car”)

- **Tipo:** Microcarro · **Região/estilo:** Europeu · **Época:** 1950s
- **Exemplo real:** BMW Isetta 300, 1955

Microcarro de 1 porta — a porta é a própria frente do carro, que abre junto com o volante e o painel. Forma de “bolha”/ovo, 2 lugares lado a lado, motor monocilíndrico traseiro de 300 cm³ e 13 cv, rodas traseiras bem próximas. Uso urbano mínimo. Produção 1955–1962.

**Características/dimensões:** 2.355 × 1.380 × 1.340 mm · entre-eixos 1.500 mm (Auto-Data — outras fontes: 2.285 mm sem para-choques)

**Imagem:** [C17-microcarro-bubble-car.jpg](img/C17-microcarro-bubble-car.jpg) — BMW Isetta 300 — a porta frontal aberta, com volante e painel. (Foto: Wheelz.me — busca de imagens, 2026-12-05; página-fonte: https://en.wheelz.me/1957-bmw-isetta-300/)

- Viabilidade: Baixa · Complexidade: Alta · Prioridade: P2
- Reutiliza: — (nenhum parâmetro atual cobre: comprimento mín. do schema é 3,30 m)
- Parâmetros propostos: car.bodyStyle += micro/kei · car.doorType (porta frontal) · ranges abaixo de 3,30 m
- Nota: A Isetta quebra duas premissas do motor: é menor que o mínimo do schema e a porta é a frente do carro (novo pivô/topologia). Entra como curiosidade de roadmap, não como alvo próximo.
- Fontes de texto: https://www.auto-data.net/en/bmw-isetta-300-13hp-44636

### C18 — Kei car (keijidosha)

- **Tipo:** Kei car · **Região/estilo:** Japonês · **Época:** 1960s
- **Exemplo real:** Honda N360, 1967

Sedan 2 portas, 4 lugares, dois volumes, motor bicilíndrico 354 cm³ de 31 cv, tração dianteira. Projetado no limite exato da regulamentação kei da época: 2.995 mm de comprimento e 1.295 mm de largura. Uso urbano japonês. Produção 1967–1972.

**Características/dimensões:** 2.995 × 1.295 × 1.346 mm · entre-eixos 2.000 mm (Wikipedia, confirmadas pelo folheto Honda 1969 — valores de 3.100 mm em algumas bases são da versão N600 de exportação)

**Imagem:** [C18-kei-car-keijidosha.jpg](img/C18-kei-car-keijidosha.jpg) — Honda N360 — o kei de 2,995 m. (Foto: ViaRETRO — busca de imagens, 2026-12-05; página-fonte: https://viaretro.com/?p=77964)

- Viabilidade: Baixa · Complexidade: Média · Prioridade: P2
- Reutiliza: car.bodyStyle=hatch/sedan (forma) — fora dos ranges mínimos
- Parâmetros propostos: car.bodyStyle += kei-tall/kei · car.regionStyle=jdm-kei · ranges mínimos menores (comp. ~2,9 m, larg. ~1,3 m)
- Nota: O kei é definido por lei (limites de comprimento/largura/motor), não por gosto: implementá-lo é criar a classe com seus limites — e é a porta de entrada do parâmetro regionStyle, hoje inexistente.
- Fontes de texto: https://en.wikipedia.org/wiki/Honda_N360

### C19 — Coupé esportivo JDM

- **Tipo:** Coupé esportivo · **Região/estilo:** Japonês · **Época:** 1980s–90s
- **Exemplo real:** Nissan Skyline GT-R (BNR32), 1989

Coupé 2 portas, 4 lugares, tração integral ATTESA E-TS, motor RB26DETT 2.6 seis em linha biturbo de 280 cv (oficial). Para-lamas alargados, aerofólio traseiro, apelido “Godzilla”. Ícone JDM e das corridas do Grupo A. Produção 1989–1994.

**Características/dimensões:** 4.545 × 1.755 × 1.340 mm · entre-eixos 2.615 mm (Nissan Heritage Collection — o R32 comum mede 4.580 × 1.695 mm, não confundir)

**Imagem:** [C19-coupe-esportivo-jdm.jpg](img/C19-coupe-esportivo-jdm.jpg) — Nissan Skyline GT-R (BNR32) — exemplar em showroom da Nissan. (Foto: Wikimedia Commons — busca de imagens, 2026-12-05; página-fonte: https://commons.wikimedia.org/wiki/Category:Nissan_Skyline_(R32)_GT-R?uselang=ja)

- Viabilidade: Média · Complexidade: Média · Prioridade: P1
- Reutiliza: car.spoiler=wing · car.archFlareMeters (para-lamas alargados) · powertrain.exhaustLayout
- Parâmetros propostos: car.bodyStyle += coupé · wheels.offsetEtMm + wheels.rearTireWidthMm (postura larga)
- Nota: A silhueta sai por aproximação, mas a postura do GT-R — roda larga e flush no arco — é exatamente o que a ausência de ET impede (gap crítico G4).
- Fontes de texto: https://www.jdmmeikan.com/cars/nissan-skyline-gt-r-r32 · https://projectjdm.org/wiki/specs/r32-gtr

### C20 — Muscle car

- **Tipo:** Muscle car (coupé) · **Região/estilo:** Americano · **Época:** 1960s
- **Exemplo real:** Dodge Charger R/T (XS29), 1969

Coupé 2 portas, 5 lugares, capô longo, teto fastback com vidro traseiro embutido (“flying buttress”) e grade com faróis escamoteáveis. V8 440 Magnum (375 cv) no R/T; opcional 426 Hemi (425 cv). É o Charger do seriado “The Dukes of Hazzard”.

**Características/dimensões:** 5.283 × 1.948 × 1.346 mm · entre-eixos 2.972 mm (UltimateSpecs/encyCARpedia, R/T — o Charger Daytona, de bico alongado, mede 5.740+ mm e não deve ser usado)

**Imagem:** [C20-muscle-car.jpg](img/C20-muscle-car.jpg) — Dodge Charger 1969 — 3/4 dianteira. (Foto: Autonews.ru — busca de imagens, 2026-12-05; página-fonte: https://www.autonews.ru/news/64b2b3a79a79474f079d1f9c)

- Viabilidade: Média · Complexidade: Média · Prioridade: P1
- Reutiliza: lights.headlampShape=popup (faróis escondidos na grade) · car.hoodStyle=power-dome · wheels.rearTireWidthMm (proposto)
- Parâmetros propostos: car.bodyStyle += coupé · car.regionStyle=us-muscle · alargar largura máx. (1,948 m > 1,92 m do schema)
- Nota: O muscle pede três coisas que faltam: coupé como família, stagger de pneus (traseiro mais largo) e 8 mm a mais de largura máxima no schema.
- Fontes de texto: https://www.ultimatespecs.com/car-specs/Dodge/132368/Dodge-Charger-R-T-(XS29)-1969-440-V8-Magnum-4-speed.html

### C21 — Sedan full-size americano (“tailfin”)

- **Tipo:** Sedan full-size · **Região/estilo:** Americano · **Época:** 1950s
- **Exemplo real:** Chevrolet Impala Sport Sedan, 1959

Sedan grande 4 portas, 5–6 lugares em banco inteiriço, “bat wings” — as lanternas traseiras em forma de asa e rabetas achatadas —, carroceria baixa e larguíssima (2,03 m). O ápice do exagero cromado dos anos 1950 nos EUA. V8 até 5,7 L.

**Características/dimensões:** 5.357 × 2.029 × 1.476 mm · entre-eixos 3.023 mm (Carfolio, sedan 1959 — altura de 1.430 mm em outras fontes é do Sport Coupe)

**Imagem:** [C21-sedan-full-size-americano-tailfin.jpg](img/C21-sedan-full-size-americano-tailfin.jpg) — Chevrolet Impala 1959 — sedan azul com as “bat wings” traseiras. (Foto: Club Alistar — busca de imagens, 2026-12-05; página-fonte: https://club-alistar.ro/detail/3090059757)

- Viabilidade: Baixa · Complexidade: Média · Prioridade: P2
- Reutiliza: seating.frontStyle=bench · car.bumperStyle=chrome · car.moldingStyle=chrome-spear
- Parâmetros propostos: car.era += fifties · rabetas (tailfins) como detalhe de perfil · largura máx. maior
- Nota: As rabetas são um detalhe de perfil que a parábola + tabelas atuais não geram; junto com a era 1950s inexistente, o full-size “tailfin” é trabalho de spline + tabela de era.
- Fontes de texto: http://www.carfolio.com/chevrolet-impala-404206

### C22 — Sedan compacto soviético

- **Tipo:** Sedan · **Região/estilo:** Russo / Soviético · **Época:** 1970s
- **Exemplo real:** VAZ-2101 “Zhiguli” (Lada 1200), 1970

Sedan 4 portas, 5 lugares, derivado do Fiat 124 com reforços para as estradas soviéticas (suspensão elevada, comando no cabeçote). O carro mais produzido da URSS (~4,85 milhões da família 2101). Motor 1.2, 62–64 cv, tração traseira. Produção 1970–1983.

**Características/dimensões:** 4.075 × 1.610 × 1.382 mm · entre-eixos 2.424 mm (Wikipedia — a tabela técnica da mesma página lista altura de 1.440 mm; divergência registrada)

**Imagem:** [C22-sedan-compacto-sovietico.jpg](img/C22-sedan-compacto-sovietico.jpg) — VAZ-2101 “Zhiguli” 1980 — sedan verde. (Foto: Wikimedia Commons — busca de imagens, 2026-12-05; página-fonte: https://www.astrosafe.co/article/lada)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P2
- Reutiliza: car.bodyStyle=sedan · dimensões dentro dos ranges · car.groundClearanceMeters elevado
- Parâmetros propostos: car.regionStyle (soviético) — apenas identidade de arquétipo, sem parâmetro geométrico novo
- Nota: Geometricamente é um sedan comum dentro dos ranges — entra hoje. O que falta é só o arquétipo regional para o sorteio ponderar suas proporções.
- Fontes de texto: https://en.wikipedia.org/wiki/VAZ-2101 · https://www.cars-directory.net/car-specs/lada/2101/2101-497/1.2-62-hp-1271/

### C23 — Sedan grande soviético (Volga)

- **Tipo:** Sedan grande · **Região/estilo:** Russo / Soviético · **Época:** 1960s
- **Exemplo real:** GAZ-24 “Volga”, 1968

Sedan 4 portas, 5–6 lugares, linhas retas (“boxy”), teto plano e grande vão interno. O carro dos diretores, táxis e órgãos oficiais na URSS — o equivalente soviético do sedan executivo. Motor 2.4 de 95 cv. Apresentado em 1967; produção em série a partir de 1970.

**Características/dimensões:** 4.735 × 1.800 × 1.490 mm · entre-eixos 2.800 mm (Wikipedia, 1ª geração)

**Imagem:** [C23-sedan-grande-sovietico-volga.jpg](img/C23-sedan-grande-sovietico-volga.jpg) — GAZ-24 “Volga” — grade de fendas verticais e linhas retas. (Foto: Busca de imagens, 2026-12-05; página-fonte: https://www.pincong.rocks/article/87092)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P2
- Reutiliza: car.bodyStyle=sedan · car.noseShape=boxy · dimensões dentro dos ranges
- Parâmetros propostos: car.regionStyle (soviético)
- Nota: Como o Lada, é um sedan dentro dos ranges atuais — a forma “caixa” sai do noseShape boxy + rake alto. Falta só o arquétipo regional.
- Fontes de texto: https://en.wikipedia.org/wiki/GAZ-24

### C24 — Jipe / off-road soviético

- **Tipo:** Jipe / off-road · **Região/estilo:** Russo / Soviético · **Época:** 1970s
- **Exemplo real:** UAZ-469, 1971

Jipe 4 portas (5 com a traseira), 7 lugares, capota de lona removível, para-brisa rebatível, 4x4 com reduzida e vão livre de 220 mm (300 mm na versão militar com eixos de portal). O utilitário militar soviético por excelência; ainda produzido como UAZ Hunter.

**Características/dimensões:** 4.025 × 1.785 × 2.050 mm · entre-eixos 2.380 mm (Wikipedia — altura varia por versão: 2.015 mm no 469B, 2.081 mm no militar)

**Imagem:** [C24-jipe-off-road-sovietico.jpg](img/C24-jipe-off-road-sovietico.jpg) — UAZ-469 — jipe militar soviético com capota de lona. (Foto: Truck Encyclopedia — busca de imagens, 2026-12-05; página-fonte: https://truck-encyclopedia.com/coldwar/ussr/UAZ-469.php)

- Viabilidade: Baixa · Complexidade: Média · Prioridade: P2
- Reutiliza: car.bodyStyle=suv (aproximação) · car.roofType=convertible-soft · car.cladding=full
- Parâmetros propostos: altura máx. maior (2.050 mm > 1,85 m do schema) · car.frameType=ladder · para-brisa rebatível (painel móvel novo)
- Nota: A altura de 2,05 m sozinha já exclui o UAZ do schema. Some-se o chassi de longarinas e o para-brisa rebatível: é um pacote P2 completo.
- Fontes de texto: https://en.wikipedia.org/wiki/UAZ-469 · https://auto-db.com/en/vehicles/16633/uaz-469-2-45-75hp

### C25 — Hatch urbano brasileiro (Gurgel)

- **Tipo:** Hatch 3 portas · **Região/estilo:** Brasileiro · **Época:** 1980s
- **Exemplo real:** Gurgel BR-800, 1988

Hatch 3 portas, 4 lugares, carroceria “Plasteel” (fibra de vidro + aço) sobre chassi tubular, motor dianteiro Enertron boxer bicilíndrico de 792 cm³ e 32 cv — projeto 100% nacional (projeto CENA, Carro Econômico Nacional), o primeiro carro totalmente projetado no Brasil. Tração traseira. Produção 1988–1991.

**Características/dimensões:** 3.195 × 1.470 × 1.480 mm · entre-eixos 1.900 mm (Wikipedia pt + Manual de Serviços Gurgel — a Wikipedia em inglês lista 1.460 mm de largura; o manual de fábrica confirma 1.470/1.480 mm)

**Imagem:** [C25-hatch-urbano-brasileiro-gurgel.jpg](img/C25-hatch-urbano-brasileiro-gurgel.jpg) — Gurgel BR-800 vermelho — o hatch do projeto CENA. (Foto: Girão Automóveis — busca de imagens, 2026-12-05; página-fonte: http://giraoautomoveis.com.br/)

- Viabilidade: Baixa · Complexidade: Média · Prioridade: P2
- Reutiliza: car.bodyStyle=hatch (forma) — fora dos ranges mínimos (3.195 mm < 3,30 m; entre-eixos 1.900 mm < 2,20 m)
- Parâmetros propostos: ranges mínimos menores · car.regionStyle=br-popular · material fibra de vidro (base.paintFinish novo)
- Nota: O BR-800 é menor que o mínimo do schema em comprimento e entre-eixos. É o caso brasileiro do mesmo problema do kei japonês: classes pequenas precisam de ranges próprios.
- Fontes de texto: https://pt.wikipedia.org/wiki/Gurgel_BR-800 · https://www.gurgel800.com.br/publicacoes/oficinamecanica/53.php

### C26 — Jipe compacto brasileiro (Gurgel)

- **Tipo:** Jipe / off-road · **Região/estilo:** Brasileiro · **Época:** 1970s
- **Exemplo real:** Gurgel Xavante X-12, 1976

Jipe 2 portas, capota de lona ou teto rígido (X-12 TR), carroceria em fibra de vidro sobre chassi Plasteel, motor VW 1600 traseiro a ar (60 cv), sistema “Selectraction” (bloqueio seletivo das rodas traseiras) e guincho manual dianteiro com cabo de 25 m. Usado pelo Exército e exportado para 30+ países. Ângulos de entrada 70° / saída 34°.

**Características/dimensões:** 3.310 × 1.590 × 1.530 mm · entre-eixos 2.040 mm (fichas técnicas BR compiladas na pesquisa)

**Imagem:** [C26-jipe-compacto-brasileiro-gurgel.jpg](img/C26-jipe-compacto-brasileiro-gurgel.jpg) — Gurgel Xavante X-12 1977 — exemplar placa preta. (Foto: Aircooled Sales / Meloja — anúncio (busca de imagens, 2026-12-05); página-fonte: https://aircooledsales.meloja.com.br/produto/gurgel-xavante-x12-1977-placa-preta/1693044?vid=2407641)

- Viabilidade: Baixa · Complexidade: Média · Prioridade: P2
- Reutiliza: car.bodyStyle=suv (aproximação) · car.roofType=convertible-soft/hardtop · car.bumperStyle (guincho não existe)
- Parâmetros propostos: entre-eixos mín. menor (2.040 mm) · car.frameType · para-choque com guincho (ver entrada P3)
- Nota: Entre-eixos abaixo do mínimo e chassi próprio: o X-12 depende do mesmo pacote do UAZ-469 (frameType + ranges), com a vantagem de ser bem menor.
- Fontes de texto: https://www.portalsaofrancisco.com.br/automoveis/gurgel-x-12

### C27 — SUV grande brasileiro (Gurgel)

- **Tipo:** SUV · **Região/estilo:** Brasileiro · **Época:** 1980s
- **Exemplo real:** Gurgel Carajás, 1984

SUV 2 portas (4 portas a partir de 1988), 5 lugares, carroceria de fibra de vidro, motor dianteiro VW AP 1.8 (94 cv) ou diesel 1.6 (50 cv) — com o câmbio na traseira ligado por um tubo de torque (“Tork Tube System”, solução transaxle). Suspensão independente nas 4 rodas, vão livre de 280 mm. O “Land Rover brasileiro”. Produção 1984–1995.

**Características/dimensões:** 4.115 × 1.705 × 1.775 mm · entre-eixos 2.550 mm (Wikipedia pt — fichas de versões específicas com valores bem menores foram desconsideradas na pesquisa)

**Imagem:** [C27-suv-grande-brasileiro-gurgel.jpg](img/C27-suv-grande-brasileiro-gurgel.jpg) — Gurgel Carajás — o “jipão” de fibra de vidro. (Foto: Autopapo — busca de imagens, 2026-12-05; página-fonte: https://autopapo.com.br/noticia/gurgel-carajas-engenharia/)

- Viabilidade: Média · Complexidade: Média · Prioridade: P2
- Reutiliza: car.bodyStyle=suv · dimensões dentro dos ranges · car.cladding
- Parâmetros propostos: car.drivetrainLayout (transaxle) · vão livre até 0,28 m (máx. atual: 0,27 m)
- Nota: Quase cabe: só o vão livre de 280 mm passa 10 mm do teto do schema. O layout transaxle é curiosidade mecânica sem reflexo visual direto — prioridade baixa.
- Fontes de texto: https://pt.wikipedia.org/wiki/Gurgel_Caraj%C3%A1s

### C28 — Hatch urbano brasileiro, evolução (Gurgel)

- **Tipo:** Hatch 3 portas · **Região/estilo:** Brasileiro · **Época:** 1990s
- **Exemplo real:** Gurgel Supermini SL, 1992

Evolução do BR-800: mesmo comprimento (3.195 mm), entre-eixos 10 cm maior (2.000 mm), desenho mais arredondado, vidros laterais que descem verticalmente (no BR-800 eram corrediços) e porta-malas com tampa de acesso (99 L). Motor Enertron 792 cm³ com 36 cv. Último automóvel da Gurgel. Produção 1992–1995.

**Características/dimensões:** 3.195 × 1.500 × 1.468 mm · entre-eixos 2.000 mm (Wikipedia pt; Carfolio registra altura de 1.470 mm — divergência de 2 mm)

**Imagem:** [C28-hatch-urbano-brasileiro-evolucao-gurgel.jpg](img/C28-hatch-urbano-brasileiro-evolucao-gurgel.jpg) — Gurgel Supermini 1992 — a evolução arredondada do BR-800. (Foto: Cool Classics Brazil — busca de imagens, 2026-12-05; página-fonte: https://www.coolclassicsbrazil.com/car/b139-gurgel-supermini-1992/)

- Viabilidade: Baixa · Complexidade: Média · Prioridade: P2
- Reutiliza: car.bodyStyle=hatch (forma) — fora dos ranges mínimos, como o BR-800
- Parâmetros propostos: ranges mínimos menores · car.regionStyle=br-popular
- Nota: Mesmo bloqueio do BR-800 (comprimento/entre-eixos mínimos). Se os ranges pequenos entrarem para kei/micro, o Supermini entra de graça no mesmo pacote.
- Fontes de texto: https://pt.wikipedia.org/wiki/Gurgel_Supermini

### C29 — Coupé esportivo brasileiro (Puma)

- **Tipo:** Coupé · **Região/estilo:** Brasileiro · **Época:** 1970s
- **Exemplo real:** Puma GTE (carroceria “P3”), 1970

Coupé 2 portas, 2 lugares, carroceria em fibra de vidro sobre chassi encurtado do Karmann-Ghia (entre-eixos 2.150 mm), motor VW boxer traseiro 1.6 a ar (70 cv) e apenas 1,16 m de altura. O esportivo fora-de-série brasileiro mais famoso. O GT original é de 1967; vira GTE em 1970 com o motor 1600.

**Características/dimensões:** 3.960 × 1.580 × 1.160 mm · entre-eixos 2.150 mm (Wikipedia pt, P3 1970–1975 — a versão 1976–1980 mede 4.000 × 1.665 × 1.200 mm)

**Imagem:** [C29-coupe-esportivo-brasileiro-puma.jpg](img/C29-coupe-esportivo-brasileiro-puma.jpg) — Puma GTE amarelo, c. 1970 — 3/4 dianteira. (Foto: Combi Kombi)

- Viabilidade: Baixa · Complexidade: Média · Prioridade: P2
- Reutiliza: — (altura 1.160 mm e entre-eixos 2.150 mm estão abaixo dos mínimos do schema: 1,32 m e 2,20 m)
- Parâmetros propostos: car.bodyStyle += coupé/roadster baixo · ranges mínimos de altura/entre-eixos · car.drivetrainLayout=RR
- Nota: O Puma é baixo demais para o schema atual — esportivos de fibra sobre plataforma VW pedem uma classe “esportivo baixo” com H-point e teto próprios.
- Fontes de texto: https://pt.wikipedia.org/wiki/Puma_GTE

### C30 — Coupé esportivo brasileiro (Miura)

- **Tipo:** Coupé · **Região/estilo:** Brasileiro · **Época:** 1970s
- **Exemplo real:** Miura Sport, 1977

Coupé 2 portas, 2 lugares, linhas em cunha inspiradas no Lamborghini Urraco, faróis escamoteáveis, carroceria em fibra de vidro sobre a plataforma do VW Brasília (sem corte no chassi) e motor VW 1600 traseiro a ar (54–65 cv, conforme a fonte). Bancos de couro e volante com regulagem elétrica de altura. Apenas 1,17 m de altura. Lançado em 14 mai 1977 (Porto Alegre/RS).

**Características/dimensões:** 4.300 mm de comprimento · 1.170 mm de altura · entre-eixos 2.400 mm (fontes BR) — largura: sem fonte encontrada nesta pesquisa

**Imagem:** [C30-coupe-esportivo-brasileiro-miura.jpg](img/C30-coupe-esportivo-brasileiro-miura.jpg) — Miura Sport — a cunha brasileira, vista traseira. (Foto: Trussty — busca de imagens, 2026-12-05; página-fonte: https://www.trussty.com/2024/10/meet-brazilian-miura-less-known-unique.html)

- Viabilidade: Baixa · Complexidade: Média · Prioridade: P2
- Reutiliza: lights.headlampShape=popup · car.noseShape=wedge (a cunha já existe)
- Parâmetros propostos: car.bodyStyle += coupé baixo · altura mín. menor · car.drivetrainLayout=RR
- Nota: A cunha e o pop-up já existem como escolhas; o bloqueio é de novo a altura (1,17 m < 1,32 m). Largura sem fonte: não estimar no gerador sem medir um exemplar.
- Fontes de texto: https://www.conexaoautomotivabr.com/2014/10/retromobilismo54-de-sport-mts-historia.html · https://omecanico.com.br/escola-de-restauracao-miura-40-anos/

### C31 — Hatch brasileiro (VW do Brasil)

- **Tipo:** Hatch 3 portas · **Região/estilo:** Brasileiro · **Época:** 1970s
- **Exemplo real:** Volkswagen Brasília 1.6, 1973

Hatch 3 portas, 5 lugares, motor traseiro boxer 1.6 a ar (58–65 cv) e dois porta-malas (dianteiro 117 L + traseiro 81–746 L). Linhas retas e traseira curta com tampa ampla. Projeto 100% brasileiro da VW; mais de 950 mil unidades. Produção 1973–1982. Atenção: a foto mostra a versão 4 portas posterior; a 1973 original era 3 portas.

**Características/dimensões:** 4.013 × 1.606 × 1.438 mm · entre-eixos 2.400 mm (Auto-Data, 3 portas 1.6 1973; Wikipedia: 4.015 × 1.605 × 1.430 mm)

**Imagem:** [C31-hatch-brasileiro-vw-do-brasil.jpg](img/C31-hatch-brasileiro-vw-do-brasil.jpg) — Volkswagen Brasília 1977 bege — exemplar placa preta. (Foto: RC Automobili — anúncio (busca de imagens, 2026-12-05); página-fonte: https://rcautomobili.com.br/sorteados/vw-brasilia-1977-bege-saara-placa-preta-207258.html)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P1
- Reutiliza: car.bodyStyle=hatch · car.doorCount=3 · dimensões dentro dos ranges
- Parâmetros propostos: car.drivetrainLayout=RR (sem efeito visual direto) · car.regionStyle=br-popular (arquétipo)
- Nota: A Brasília cabe inteira no schema atual — é o brasileiro mais fácil do catálogo. O motor traseiro não muda a silhueta; só o arquétipo regional falta.
- Fontes de texto: https://en.wikipedia.org/wiki/Volkswagen_Brasilia · https://www.auto-data.net/en/volkswagen-brasilia-3-door-1.6-58hp-43523

### C32 — Sedan híbrido (japonês)

- **Tipo:** Sedan · **Região/estilo:** Japonês · **Época:** 1990s
- **Exemplo real:** Toyota Prius (NHW10, 1ª geração), 1997

Correção importante da pesquisa: o Prius NHW10 de 1997 é um sedan de 4 portas, não um hatch/liftback (o liftback só veio na 2ª geração, 2003). Sedan compacto com o sistema Toyota Hybrid System (motor 1.5 + elétrico) — o primeiro híbrido produzido em massa no mundo. 5 lugares. Lançado em 10 dez 1997, só no Japão.

**Características/dimensões:** 4.275 × 1.695 × 1.490 mm · entre-eixos 2.550 mm (Toyota Global, ficha oficial — Carfolio lista largura de 1.675 mm; usar o valor oficial)

**Imagem:** [C32-sedan-hibrido-japones.jpg](img/C32-sedan-hibrido-japones.jpg) — Toyota Prius 1ª geração — o sedan híbrido de 1997. (Foto: Automobile Council — busca de imagens, 2026-12-05; página-fonte: https://automobile-council.com/special/322/)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P1
- Reutiliza: car.bodyStyle=sedan · powertrain.type=hybrid · car.noseShape=aero-formula (aproximação)
- Parâmetros propostos: — (nenhum parâmetro novo necessário)
- Nota: Totalmente coberto: sedan + powertrain híbrido já existem. Serve de âncora para a era 1990s japonesa no sorteio.
- Fontes de texto: https://www.toyota-global.com/company/history_of_toyota/75years/vehicle_lineage/car/id60012360/index.html

### C33 — SUV coupé

- **Tipo:** SUV coupé · **Região/estilo:** Europeu · **Época:** 2010s
- **Exemplo real:** Range Rover Evoque Coupé (L538, 3 portas), 2011

SUV compacto premium de 3 portas com teto fortemente descendente e linha de cintura alta — o “coupé” da linha Evoque (havia também o 5 portas). Tração integral, vão livre de 215 mm, porta-malas de 550 L. Definiu o segmento SUV coupé compacto premium. Produção 2011–2018.

**Características/dimensões:** 4.371 × 1.900 × 1.605 mm · entre-eixos 2.660 mm (Wikipedia, 3 portas — versões de catálogo: 4.355 mm; largura com espelhos: 1.965 mm)

**Imagem:** [C33-suv-coupe.jpg](img/C33-suv-coupe.jpg) — Range Rover Evoque Coupé 3 portas — anúncio. (Foto: Gumtree — busca de imagens, 2026-12-05; página-fonte: https://www.gumtree.com/p/land-rover/2011-land-rover-range-rover-evoque-2.2-sd4-dynamic-3dr-auto-lux-pack-coupe-diesel-automatic/1801735902)

- Viabilidade: Média · Complexidade: Alta · Prioridade: P0
- Reutiliza: car.bodyStyle=suv + car.rearShape=sloped · car.beltLineRatio alto · car.doorCount=3
- Parâmetros propostos: car.sideProfileId · car.beltRiseMm (a cintura alta e ascendente é a assinatura do tipo)
- Nota: O SUV coupé é o teste de estresse da spline: teto que cai sem virar hatch. Com a parábola atual, ele sai “SUV com traseira cortada”, não coupé.
- Fontes de texto: https://en.wikipedia.org/wiki/Range_Rover_Evoque

### C34 — SUV coupé elétrico (2020s)

- **Tipo:** SUV coupé elétrico · **Região/estilo:** Americano · **Época:** 2020s
- **Exemplo real:** Ford Mustang Mach-E Standard Range, 2020

SUV elétrico 5 portas com silhueta de coupé (teto descendente, capô longo), sem grade dianteira tradicional, plataforma BEV dedicada, tração traseira ou integral. Representa a virada elétrica dos anos 2020 e o uso do nome Mustang fora do coupé V8.

**Características/dimensões:** 4.713 × 1.881 × 1.624 mm · entre-eixos 2.984 mm (Auto-DB, Standard Range 2020 — Auto-Data agrega 4.750 × 1.882 × 1.648 mm para a linha; divergência por versão GT)

**Imagem:** [C34-suv-coupe-eletrico-2020s.jpg](img/C34-suv-coupe-eletrico-2020s.jpg) — Ford Mustang Mach-E — SUV coupé elétrico azul. (Foto: Busca de imagens, 2026-12-05; página-fonte: https://happy-carparts.ru/usa/f0003255)

- Viabilidade: Média · Complexidade: Média · Prioridade: P1
- Reutiliza: car.bodyStyle=suv + rearShape=sloped · car.grilleStyle=closed · powertrain.type=electric · lights.headlampShape=slim-led
- Parâmetros propostos: lights.headlampHeightMm (o slim real é mais baixo que o socket atual) · car.frameType=skateboard
- Nota: Quase tudo existe — o gargalo é o farol: o slim-led do Mach-E é uma forma escalada para um socket de 75–155 mm, quando o real é bem mais fino (gap crítico dos faróis).
- Fontes de texto: https://auto-db.com/en/vehicles/38064/ford-mustang-mach-e-standard-range-75-7-kwh-269hp-awd

## 2 · Peças externas

### F1 — Farol selado (sealed beam)

- **Tipo:** Farol — refletor halógeno selado · **Região/estilo:** Americano / global · **Época:** 1940–1983
- **Exemplo real:** Chevrolet Bel Air 1955 (redondo 7 pol.); Chevrolet Express (último selado retangular, até 2017)

Unidade única e selada que combina filamento, refletor e lente de vidro num só bloco substituível. Circular (dominante nos EUA 1940–1975) ou retangular (a partir de 1975). A norma travava o formato — e o formato ditava o desenho da dianteira. Aparece em praticamente qualquer carroceria norte-americana 1940–1983 e em utilitários/jeeps muito além disso.

**Características/dimensões:** Redondo 7 pol. = Ø 178 mm (1 por lado, EUA 1940–1957) · redondo 5,75 pol. = Ø 146 mm (2 por lado, desde 1957) · retangular 200 × 142 mm (sistema de 2) e 165 × 100 mm (sistema de 4), permitidos nos EUA a partir de 1975 · faróis compostos com lâmpada substituível liberados em 1983 (1º uso em volume: Lincoln Mark VII 1984)

**Imagem:** [F1-farol-selado-sealed-beam.jpg](img/F1-farol-selado-sealed-beam.jpg) — Farol redondo clássico — a era do sealed beam. (Foto: Pexels)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P1
- Reutiliza: lights.headlampShape=round / twin-round / rectangular · lights.bezelFinish
- Parâmetros propostos: lights.headlampHeightMm / headlampWidthFrac (tamanhos normatizados Ø146/Ø178 como presets de era)
- Nota: As formas já existem; o que falta é o tamanho ser parâmetro — os diâmetros selados são valores fixos de norma, perfeitos como defaults por era na gramática de farol (lights v3).
- Fontes de texto: https://www.classiccarstodayonline.com/2022/05/09/a-brief-history-of-headlamp-styles-in-the-u-s/ · https://lightthetrack.com/what-are-sealed-beam-headlights/

### F2 — Farol escamoteável / pop-up

- **Tipo:** Farol — hidden headlamp · **Região/estilo:** Global (esportivos) · **Época:** 1968–2004
- **Exemplo real:** Chevrolet Corvette C5 (1997–2004) e Lotus Esprit S4 (até 2004) — últimos de volume; Mazda MX-5 NA, RX-7 FD

Conjunto que fica oculto sob o capô/para-lama com as luzes apagadas e gira/levanta ao acender. A tampa carenada se integra à linha do capô quando fechada. Permitia nariz baixo e aerodinâmico cumprindo a altura mínima de farol exigida por norma. Desapareceu por proteção a pedestres (normas ECE/UE), custo, peso e complexidade — não por proibição expressa. A foto mostra um RX-7 FD com os faróis fechados.

**Imagem:** [F2-farol-escamoteavel-pop-up.jpg](img/F2-farol-escamoteavel-pop-up.jpg) — Mazda RX-7 FD (R1 1993) — faróis pop-up fechados, integrados ao capô. (Foto: RM Sotheby's via Hypercars.io)

- Viabilidade: Alta · Complexidade: Média · Prioridade: P1
- Reutiliza: lights.headlampShape=popup — já implementado, com tampa, slot e clipe de pose próprio no módulo lights
- Parâmetros propostos: lights.headlampHeightMm (dimensionar pelo farol abrigado: selado Ø146–178 ou projetor)
- Nota: É o caso mais completo do módulo atual: o pop-up tem geometria e animação próprias. A altura do conjunto é proposta (sem fonte) — dimensionar pelo farol que ele abriga.
- Fontes de texto: https://en.wikipedia.org/wiki/Pop-up_headlights · https://www.autoblog.com/features/this-is-what-killed-the-pop-up-headlight-for-good

### F3 — Farol projetor (elipsoidal)

- **Tipo:** Farol — projetor / polyellipsoidal · **Região/estilo:** Europeu / global · **Época:** 1986 em diante
- **Exemplo real:** BMW Série 7 E32 (1986–1994) — 1º carro de volume com projetor polielipsoidal; o mesmo carro estreou o xenônio de série em 1991 (750iL)

Fonte de luz no foco de um refletor elipsoidal + lente condensadora na frente, produzindo feixe nítido com corte definido. A lente circular em destaque dentro do conjunto é bem menor que o refletor que substitui. Feixe mais controlado e preciso, permitindo conjuntos menores e mais baixos. Base do xenônio/HID e depois do LED.

**Características/dimensões:** Diâmetro da lente ~63–76 mm (2,5–3 pol., padrão de retrofit) — sem fonte / proposto: nenhuma fonte pública com a medida foi localizada nesta rodada

**Imagem:** [F3-farol-projetor-elipsoidal.jpg](img/F3-farol-projetor-elipsoidal.jpg) — Lente de farol projetor — serviço de substituição (Porsche 987). (Foto: Lightwerkz)

- Viabilidade: Média · Complexidade: Média · Prioridade: P1
- Reutiliza: lights.* — o módulo já tem projetor cilíndrico como canal de luz · lights.drlStyle=ring (anel ao redor do projetor)
- Parâmetros propostos: lights.headlampHeightMm · módulo projetor como sub-forma do contorno (lente Ø dentro do housing)
- Nota: O projetor existe como emissor, não como forma parametrizável do conjunto. A gramática lights v3 deve tratá-lo como sub-geometria com diâmetro próprio.
- Fontes de texto: https://pro-lite.co.uk/automotive-lighting-lighting-the-road-ahead/

### F4 — Farol LED slim + DRL em U/L

- **Tipo:** Farol — LED slim · **Região/estilo:** Global (premium) · **Época:** 2004 em diante
- **Exemplo real:** Audi e-tron GT (2021–) — slim full LED de série; Audi A8 W12 (2004) — 1º DRL de LED de produção; Audi R8 (2008) — 1º full LED de produção

Conjunto de altura muito reduzida cuja assinatura luminosa é uma faixa fina de LED (horizontal, “U”, “L” ou “sobrancelha”). Iluminação principal + DRL como identidade visual da marca; o LED compacto liberou o desenho baixo do capô. É o tipo que mais evidencia o erro da faixa fixa de 75–155 mm do gerador: a faixa visível pode ter poucas dezenas de mm.

**Características/dimensões:** Nenhuma altura em mm publicada foi localizada — sem fonte / proposto: faixa luminosa visível ~25–60 mm (estimativa de trabalho; medir em foto com escala antes de fixar)

**Imagem:** [F4-farol-led-slim-drl-em-u-l.jpg](img/F4-farol-led-slim-drl-em-u-l.jpg) — Audi e-tron — detalhe do farol LED slim com DRL em faixa. (Foto: SGCarMart / EV Central — busca de imagens, 2026-12-05; página-fonte: https://www.sgcarmart.com/articles/car-reviews/audi-q8-sportback-e-tron-55-a-first-drive-review-33165)

- Viabilidade: Baixa · Complexidade: Média · Prioridade: P1
- Reutiliza: lights.headlampShape=slim-led (só o contorno) · lights.drlStyle=strip (o “L” já é a strip atual)
- Parâmetros propostos: lights.headlampHeightMm com mínimo de 10 mm · lights.drlStyle += eyebrow / four-point / light-bar
- Nota: Gap crítico nº 3 do projeto: o slim-led existe como forma, mas o socket de 75–155 mm o transforma num “retângulo alto e gordo”. Sem altura mínima de ~10 mm, o tipo não é representável.
- Fontes de texto: https://www.audiusa.com/en/inside-the-rings/audi-lighting/ · https://carbuzz.com/the-first-car-daytime-running-lights-is-21-years-old/

### F5 — Light bar (barra de luz LED)

- **Tipo:** Farol auxiliar — barra LED · **Região/estilo:** Global (off-road) · **Época:** 2010 em diante
- **Exemplo real:** Aplicação típica em picapes e 4x4 (Jeep Wrangler, Ford F-150); produto de referência: RIGID Industries Adapt (10–50 pol.)

Barra linear com fileira(s) de LEDs, reta ou curva, montada no teto, para-choque, grade ou rack. Perfil retangular alongado, single-row (baixo) ou dual-row (alto). Iluminação auxiliar de longo alcance para fora de estrada/trabalho; não é farol homologado de uso urbano na maioria dos mercados. Feixes: spot, flood e combo.

**Características/dimensões:** Comprimentos 10–50 pol. (254–1.270 mm) · RIGID Adapt 10 pol.: 277 mm de largura × 97 mm de altura, 80 W, 6.848 lm brutos · 50 pol.: 1.325 mm, 400 W, 34.240 lm (fichas RIGID compiladas na pesquisa)

**Imagem:** [F5-light-bar-barra-de-luz-led.jpg](img/F5-light-bar-barra-de-luz-led.jpg) — Barra de luz LED reta — foto de produto. (Foto: Ventas y Ofertas — foto de produto)

- Viabilidade: Média · Complexidade: Média · Prioridade: P1
- Reutiliza: — (não existe light bar no módulo lights atual)
- Parâmetros propostos: lights.lightBarFront (bool) · variante de teto/para-choque como acessório de picape/SUV
- Nota: A barra de teto é acessório clássico de picape/SUV e tem dimensões de produto bem documentadas — implementação direta como primitiva retangular + canal emissivo.
- Fontes de texto: https://omahasportsandgames.com/collections/off-road-accessories/products/rigid-industries-adapt-led-light-bar-black

### F6 — Farol matriz / adaptativo

- **Tipo:** Farol — Matrix LED / Digital Matrix · **Região/estilo:** Europeu (premium) · **Época:** 2013 em diante
- **Exemplo real:** Audi A8 (fim de 2013) — 1º Matrix LED de produção, 25 LEDs de alto por farol; Audi e-tron Sportback (2019) — Digital Matrix com ~1,3 milhão de micromirrors por farol

Farol alto dividido em dezenas (depois milhares/milhões) de segmentos de LED controlados individualmente por câmera, apagando só a zona dos outros veículos e mantendo o resto iluminado; inclui luz de curva e animações de boas-vindas. Visualmente: conjunto com múltiplos módulos segmentados e assinatura de DRL marcante.

**Imagem:** [F6-farol-matriz-adaptativo.jpg](img/F6-farol-matriz-adaptativo.jpg) — Audi e-tron Sportback — “Digital Matrix Light” gravado no farol. (Foto: Paul Tan)

- Viabilidade: Baixa · Complexidade: Alta · Prioridade: P2
- Reutiliza: lights.emissiveIntensity · canais de luz existentes (baixo/alto separados)
- Parâmetros propostos: lights.matrixPixel (bool cosmético: segmentação visual do conjunto) — fotometria/beam pattern fica fora do escopo
- Nota: Como forma, é um conjunto segmentado (barato de desenhar); como função, exigiria simulação de luz — que o projeto deliberadamente não faz. Entrar só como visual, marcado P2.
- Fontes de texto: https://www.audiusa.com/en/inside-the-rings/audi-lighting/ · https://www.autoindustriya.com/auto-industry-news/audi-to-debut-matrix-led-headlights-in-new-a8.html

### A1 — Lip spoiler (+ roof spoiler)

- **Tipo:** Aerofólio — lip / roof-end · **Região/estilo:** Global · **Época:** 1990 em diante
- **Exemplo real:** BMW Série 5 G60 / M5 G90 (2024–) — lip estilo M Performance (foto); roof spoiler típico de hatches/SUVs esportivos

Lâmina fina e baixa colada/parafusada na borda da tampa do porta-malas (lip) ou na extremidade do teto sobre o vidro traseiro (roof spoiler, comum em hatches/SUVs). “Estraga” o fluxo que se desprende da traseira, reduzindo sustentação (lift) e, em alguns casos, arrasto; em carros de rua o efeito é pequeno e sobretudo estético.

**Características/dimensões:** Altura de 10–40 mm acima da tampa — sem fonte / proposto; comprimento ≈ largura da tampa do porta-malas

**Imagem:** [A1-lip-spoiler-roof-spoiler.jpg](img/A1-lip-spoiler-roof-spoiler.jpg) — Lip spoiler traseiro estilo M Performance (BMW Série 5 G60) — foto de produto. (Foto: AvoRo Design — foto de produto)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P1
- Reutiliza: car.spoiler=roof-lip (roof) — o lip de tampa sai da mesma primitiva
- Parâmetros propostos: car.spoilerHeightMm (0–250 mm, faixa a calibrar)
- Nota: A escolha discreta já existe; parametrizar a altura transforma o lip/roof num contínuo único — trabalho pequeno dentro de buildSpoiler.
- Fontes de texto: https://en.wikipedia.org/wiki/Rear_spoiler

### A2 — Ducktail (+ whale tail)

- **Tipo:** Aerofólio — tampa integrada · **Região/estilo:** Europeu (Porsche) · **Época:** 1973 em diante
- **Exemplo real:** Porsche 911 Carrera RS 2.7 (1973) — 1º esportivo de produção com spoilers; whale tail: 911 Turbo 3.0 “930” (1975–1989)

Tampa traseira com a borda levantada em rampa suave, como a cauda de um pato (ducktail, pequena e integrada) ou sua evolução maior e mais larga com grade de ventilação (whale tail, que no 911 Turbo também aloja o intercooler; a partir de 1978, a variante “tea tray”, de laterais elevadas). Cancela a sustentação traseira e gera downforce com pouco arrasto, além de melhorar o resfriamento do motor traseiro.

**Características/dimensões:** Sem medidas publicadas localizadas — sem fonte / proposto (altura da rampa ~40–80 mm acima da linha da tampa)

**Imagem:** [A2-ducktail-whale-tail.jpg](img/A2-ducktail-whale-tail.jpg) — Ducktail aparafusado em Porsche 911 (997) — foto de produto. (Foto: Better Bodies Motorsport — foto de produto)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P1
- Reutiliza: car.spoiler=ducktail · car.trunklidAngleDegrees (proposto, DrivAerNet++ −8…+20°)
- Parâmetros propostos: car.spoilerHeightMm
- Nota: O ducktail é literalmente um ângulo de tampa: o delta trunklidAngle do pacote DrivAerNet++ (P0-4) o cobre com default 0, sem quebrar presets.
- Fontes de texto: https://en.wikipedia.org/wiki/Rear_spoiler · https://www.motorauthority.com/news/1137173_duck-tales-history-of-the-porsche-ducktail-and-carrera-rs-2-7

### A3 — GT wing / asa pedestal

- **Tipo:** Aerofólio — asa sobre suportes · **Região/estilo:** Global (pista) · **Época:** 1990 em diante
- **Exemplo real:** Porsche 911 GT3 RS (991/992) — asa fixa de grande porte; aftermarket: Voltex Type 2 (Japão)

Perfil aerodinâmico sustentado por dois ou mais pedestais, afastado da carroceria para trabalhar em ar limpo. Lâmina com corda (profundidade) definida, ângulo ajustável e endplates nas pontas; 1 ou 2 elementos. Gera downforce real em alta velocidade, ao custo de arrasto. Típico de pista, time attack e versões GT3/RS.

**Características/dimensões:** Voltex Type 2 (aftermarket, fonte): larguras 1.400–1.700 mm · corda 300 mm · alturas de suporte 80–275 mm · J's Racing (Civic Type R FK8): 1.600 mm × 195 mm, 3,5 kg, 15 estágios de ajuste

**Imagem:** [A3-gt-wing-asa-pedestal.jpg](img/A3-gt-wing-asa-pedestal.jpg) — Porsche 911 GT3 RS — a asa pedestal de fábrica, em detalhe. (Foto: Autogen.pl — busca de imagens, 2026-12-05; página-fonte: https://autogen.pl/gallery-1136-porsche-911-gt3-rs.html)

- Viabilidade: Alta · Complexidade: Média · Prioridade: P1
- Reutiliza: car.spoiler=wing / gt-wing / formula-wing (3 das 6 escolhas atuais)
- Parâmetros propostos: car.spoilerChordMm (150–400 mm, a calibrar) · car.spoilerSpanFrac (0,5–1,0) · car.spoilerHeightMm · car.spoilerAngleDegrees (0–25°)
- Nota: A geometria existe; faltam as 4 dimensões. As faixas de aftermarket (Voltex/J's) dão âncoras reais para calibrar corda, envergadura e altura de suporte.
- Fontes de texto: https://bulletproofautomotive.com/product/voltex-type-2-gt-wing/ · https://balladesports.com/products/js-racing-17-civic-type-r-fk83d-gt-wing-type-1-spoiler

### A4 — Aerofólio ativo / retrátil

- **Tipo:** Aerofólio — ativo · **Região/estilo:** Europeu (premium) · **Época:** 2005 em diante
- **Exemplo real:** Porsche 911 (992) — Eco a 90 km/h, Performance a 170 km/h, air brake em frenagem; Bugatti Veyron — asa a 220 km/h, freio a 55° em <0,4 s

Spoiler/asa embutido que se eleva automaticamente acima de certa velocidade (motor elétrico, comando eletrônico), com posições intermediárias (Eco/Performance) e função de freio aerodinâmico (air brake) em frenagens fortes. Recolhido, some no desenho da tampa. Downforce só quando necessário, sem penalizar arrasto e estética em baixa velocidade. A foto mostra o Panamera Turbo com o spoiler desdobrado.

**Características/dimensões:** Ângulo de air brake de 55° (Veyron, fonte); alturas de deploy variam por modelo — sem fonte / proposto para valores genéricos

**Imagem:** [A4-aerofolio-ativo-retratil.jpg](img/A4-aerofolio-ativo-retratil.jpg) — Porsche Panamera Turbo — spoiler retrátil desdobrado. (Foto: Evo)

- Viabilidade: Média · Complexidade: Média · Prioridade: P2
- Reutiliza: car.spoiler (formas estáticas) · sistema de poses/clipes do módulo lights como precedente de animação
- Parâmetros propostos: pose de spoiler (recolhido/desdobrado) como clipe — análogo aos 14 clipes de pose das luzes
- Nota: A forma estática já é gerável; o “ativo” é uma pose a mais no sistema de clipes que o projeto já usa para faróis e painéis. Não exige nova topologia, mas exige convenção de pose persistente (hoje pose é estado de sessão).
- Fontes de texto: https://www.carscoops.com/2019/02/discover-active-aerodynamics-define-new-porsche-911/ · https://en.wikipedia.org/wiki/Air_spoiler

### H1 — Capô flat (liso)

- **Tipo:** Capô — base · **Região/estilo:** Global · **Época:** Todas
- **Exemplo real:** Ford conversível Flathead V8, anos 1930 (foto); Tesla Model 3 — capô liso e fechado, sem grade nem scoop

Capô plano, sem relevo, protuberância ou abertura: superfície lisa seguindo a linha da carroceria. É a base neutra — padrão de sedãs, hatches e da maioria dos carros até os anos 1960 e de quase todos os EVs atuais (sem motor a combustão para alimentar). É o “zero” do gerador procedural: todos os outros tipos são variações sobre ele.

**Características/dimensões:** Sem medidas específicas — sem fonte / proposto (definido pela carroceria; relevo ~0 mm)

**Imagem:** [H1-capo-flat-liso.jpg](img/H1-capo-flat-liso.jpg) — Ford conversível Flathead V8, anos 1930 — capô liso de época. (Foto: Classic & Sports Car)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P0
- Reutiliza: car.hoodStyle=stock · HOOD_CROWN 0,034 (hoje literal em sections.ts)
- Parâmetros propostos: car.hoodCrownMm (10–60 mm, default 34)
- Nota: Já é o default. Expor a coroa do capô como parâmetro é parte do pacote “literais viram tabela/parâmetro” — custo quase zero.

### H2 — Power bulge (protuberância)

- **Tipo:** Capô — relevo central · **Região/estilo:** Americano (muscle) · **Época:** 1960 em diante
- **Exemplo real:** Plymouth 'Cuda 1973 (foto — dois power bulges, scoop e louvers no cowl); Dodge Challenger SRT Hellcat (atual)

Elevação central longitudinal do capô, geralmente em dois relevos paralelos, para acomodar motor/admissão altos sem elevar o capô inteiro. “Corcova” suave e larga, às vezes com scoop integrado e louvers no cowl. Folga para o motor + sinal visual de performance. Ícone dos muscle cars.

**Características/dimensões:** Altura do relevo ~40–90 mm acima da linha do capô — sem fonte / proposto

**Imagem:** [H2-power-bulge-protuberancia.jpg](img/H2-power-bulge-protuberancia.jpg) — Plymouth 'Cuda 1973 “Hellfish” — power bulges, scoop e louvers no cowl. (Foto: MotorTrend / Hot Rod)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P1
- Reutiliza: car.hoodStyle=power-dome · HOOD_DROP por noseShape (tabela em layout.ts)
- Parâmetros propostos: car.hoodDropMm (0–120 mm) · altura do dome como contínuo
- Nota: O power-dome já é uma das 5 formas de capô. Parametrizar altura/queda é transformar a tabela por noseShape em contínuo com default — viabilidade alta.
- Fontes de texto: https://motorstate.com/heres-the-scoop-on-hood-scoops/

### H3 — Scoop ram-air / cowl induction / shaker

- **Tipo:** Capô — aberturas de admissão · **Região/estilo:** Americano (muscle) · **Época:** 1968–1981 (auge)
- **Exemplo real:** Chevrolet Camaro Z/28 1969 (cowl); Pontiac Firebird Trans Am 1970–81 (shaker, foto); Ford Mustang Mach 1 428 CJ 1969 (shaker)

Aberturas elevadas no capô para admitir ar frio no motor, em três variantes: ram-air (boca para a frente, usa a pressão do ar em velocidade); cowl induction (boca para trás, na base do para-brisa — zona de alta pressão; parece “ao contrário”, mas funciona); shaker (scoop aparafusado direto no filtro de ar, atravessa um buraco no capô e vibra com o motor). Ganho real: +23 cv medidos num GTO Ram Air II a 91 mph em teste de 1968 citado na pesquisa.

**Características/dimensões:** Sem medidas publicadas localizadas — sem fonte / proposto

**Imagem:** [H3-scoop-ram-air-cowl-induction-shaker.jpg](img/H3-scoop-ram-air-cowl-induction-shaker.jpg) — Pontiac Firebird Trans Am 1979 — o shaker scoop sobre o capô. (Foto: Hypercars.io — anúncio Bring a Trailer)

- Viabilidade: Alta · Complexidade: Média · Prioridade: P1
- Reutiliza: car.hoodStyle=twin-scoop / vented-tuner / carbon-tuner
- Parâmetros propostos: car.hoodScoopWidthMm (0–400 mm, 0 = sem scoop) · variante cowl/shaker como sub-forma
- Nota: O scoop duplo existe; cowl (invertido) e shaker (que atravessa o capô e vibra) são sub-formas novas sobre a mesma primitiva de abertura — o shaker ainda pede o furo no painel do capô, que o sistema de painéis já sabe recortar.
- Fontes de texto: https://motorstate.com/heres-the-scoop-on-hood-scoops/ · https://ww2.motorists.org/blog/a-shaker-that-scoops/

### H4 — NACA duct + extrator / louver

- **Tipo:** Capô — aberturas embutidas · **Região/estilo:** Europeu / competição · **Época:** 1956 em diante
- **Exemplo real:** NACA duct: criado pelo NACA em 1945; 1º carro: Vanwall F1 1956; produção: Ford GT40, Ferrari F40, Lamborghini Countach, Dodge Viper. Foto: Ferrari 308 GT4 1977

NACA duct: entrada de ar submersa — rampa suave embutida na superfície, que se alarga e aprofunda, com paredes curvas que criam vórtices e desviam a camada-limite; admite ar com arrasto mínimo, sem nada protuberante. Extrator/louver: fendas ou venezianas para extrair o ar quente do cofre do motor (um NACA apontado para trás funciona como extrator). Boca trapezoidal/quadrada rente à chapa.

**Características/dimensões:** Rampa tipicamente ~7° (Revzilla); demais medidas — sem fonte / proposto

**Imagem:** [H4-naca-duct-extrator-louver.jpg](img/H4-naca-duct-extrator-louver.jpg) — Ferrari 308 GT4 1977 — dutos NACA nas laterais/capô. (Foto: Car and Classic)

- Viabilidade: Média · Complexidade: Média · Prioridade: P1
- Reutiliza: car.hoodStyle=vented-tuner (louvers aproximados)
- Parâmetros propostos: primitiva NACA (rampa submersa ~7°) como recorte/embutido no painel do capô
- Nota: O NACA é o oposto do scoop: subtrai em vez de somar. Exige uma primitiva de depressão no painel — nova, mas localizada; o ângulo de rampa tem fonte (≈7°).
- Fontes de texto: https://en.wikipedia.org/wiki/NACA_duct · https://www.revzilla.com/common-tread/whats-a-naca-duct-why-do-fast-motorcycles-have-them

### G1 — Grade kidney (duplo rim)

- **Tipo:** Grade — assinatura de marca · **Região/estilo:** Europeu (BMW) · **Época:** 1933 em diante
- **Exemplo real:** BMW 303 (1933–34) — 1º BMW com kidney; foto: BMW X7 atual, com o kidney gigante

Duas aberturas verticais lado a lado, separadas por barra central, com topo e base arredondados — os “dois rins”. Par de aberturas altas e estreitas (clássico) a enormes e verticais (atual). Originalmente admissão de ar para o radiador; hoje sobretudo assinatura de marca — inclusive em EVs, onde vira painel fechado.

**Características/dimensões:** A BMW não publica dimensões do kidney (ausência registrada em fonte secundária) — sem fonte / proposto: parametrizar por proporção da largura da dianteira (clássico ~25–35%; atual até ~50%)

**Imagem:** [G1-grade-kidney-duplo-rim.jpg](img/G1-grade-kidney-duplo-rim.jpg) — BMW X7 2023 — o kidney em sua fase gigante. (Foto: CarExpert)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P1
- Reutiliza: car.grilleStyle=twin-kidney — já existe como escolha
- Parâmetros propostos: car.grilleWidthFrac (0,3–1,0) · car.grilleHeightMm (60–300 mm) — faixas a calibrar
- Nota: A forma kidney já é uma das 6 grades. O que evolui é o tamanho: o kidney cresceu de ~30% para ~50% da frente entre 1933 e hoje — sem width/height como parâmetros, essa história não é contável.
- Fontes de texto: https://en.wikipedia.org/wiki/BMW_303 · https://www.bmwgroup-classic.com/en/stories/article/kidney-logo-in-transition.html

### G2 — Grade singleframe (moldura única)

- **Tipo:** Grade — assinatura de marca · **Região/estilo:** Europeu (Audi) · **Época:** 2004 em diante
- **Exemplo real:** Audi A8 W12 (jan 2004) — 1º singleframe completo de produção; Audi A6 C6 (2004–2011, foto)

Uma só moldura trapezoidal que une as aberturas superior e inferior numa peça única, com os quatro anéis dentro da parte superior. Trapézio largo, mais largo em cima, contornado por friso cromado. Identidade visual da Audi + admissão de ar; nas versões elétricas vira painel fechado com cores invertidas. Inspiração: bocas dos Auto Union de GP dos anos 1930.

**Características/dimensões:** Sem medidas publicadas localizadas — sem fonte / proposto (largura típica ~60–75% da largura da dianteira)

**Imagem:** [G2-grade-singleframe-moldura-unica.jpg](img/G2-grade-singleframe-moldura-unica.jpg) — Audi A6 2010 — a grade singleframe. (Foto: MotorTrend / Hot Rod)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P1
- Reutiliza: car.grilleStyle=bar/slot (aproximação atual) · car.grilleStyle=closed (versão EV fechada)
- Parâmetros propostos: forma trapezoidal como variante de contorno · car.grilleFrameStyle (none/chrome/body-color/black)
- Nota: O singleframe é um contorno (trapézio + moldura) sobre a gramática de grade existente — entra junto com lights v3, porque grade e farol formam a “face” do carro.
- Fontes de texto: https://www.hemmings.com/stories/future-throwback/

### G3 — Grade cascata / malha

- **Tipo:** Grade — cascading + mesh · **Região/estilo:** Coreano / global · **Época:** 2017 em diante
- **Exemplo real:** Hyundai Sonata facelift (2017, ano-modelo 2018) — estreia da cascading grille; a versão 2.0T usa malha diamante. Foto: detalhe de grade em malha de um Mustang

Cascata: grade grande de altura total que “desce” em cascata pelo nariz, afilando para baixo (a Hyundai diz emular aço fundido escorrendo e um vaso celadon coreano). Malha: preenchimento em padrão de rede — colmeia (honeycomb), losango ou diamante — em vez de barras; variante esportiva da mesma grade. Abertura única e larga com textura de malha: admissão + agressividade visual.

**Características/dimensões:** Sem medidas publicadas — sem fonte / proposto

**Imagem:** [G3-grade-cascata-malha.jpg](img/G3-grade-cascata-malha.jpg) — Ford Mustang Mach 1 2021 — detalhe da grade em malha com o emblema. (Foto: MotorTrend — busca de imagens, 2026-12-05; página-fonte: https://www.motortrend.com/reviews/2021-ford-mustang-mach-1-first-test-review/photos)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P1
- Reutiliza: car.grilleStyle=mesh (a malha já existe)
- Parâmetros propostos: car.grilleMeshDensity (0–1: 0 = lisa/fechada, 1 = malha densa) · perfil em cascata como contorno
- Nota: A malha existe como escolha discreta; densidade contínua + contorno em cascata são extensões baratas da mesma geometria.
- Fontes de texto: https://www.motortrend.com/news/hyundai-sonata-gets-eight-speed-auto-cascading-grille

### G4 — Grade vertical — Jeep 7-slot

- **Tipo:** Grade — 7 fendas verticais · **Região/estilo:** Americano (Jeep) · **Época:** 1945 em diante
- **Exemplo real:** Willys CJ-2A (1945) — 1º civil com 7 slots; foto: Jeep Wrangler Rubicon 2017. Todos os Jeep desde 1998 usam 7 slots

Sete fendas verticais alongadas num painel de aço estampado, flanqueadas pelos faróis redondos: a “face” da Jeep, defendida judicialmente como marca registrada. História documentada: o jipe militar usava grade de barras soldadas, depois painel Ford de 9 slots (1942); o civil CJ-2A (1945) perdeu os 2 slots externos para caber faróis maiores — sobraram 7. Os mitos (7 continentes, 7 mares) não têm documento.

**Características/dimensões:** Contagem: 7 slots (fonte); medidas em mm — sem fonte / proposto

**Imagem:** [G4-grade-vertical-jeep-7-slot.jpg](img/G4-grade-vertical-jeep-7-slot.jpg) — Jeep Wrangler Rubicon 2017 — as 7 fendas (imagem de catálogo). (Foto: Dealer.com / Jeep)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P1
- Reutiliza: car.grilleStyle=slot (fendas verticais já existem) · lights.headlampShape=round (a face completa)
- Parâmetros propostos: contagem de slots como parâmetro de padrão (7 = Jeep; genérico para outras marcas)
- Nota: O slot atual já desenha fendas; fixar a contagem em 7 como preset de padrão é trivial — e a “face” se completa com o farol redondo ao lado.
- Fontes de texto: https://offroadhandbook.com/why-does-jeep-have-7-slots/

### G5 — Sem grade (EV — dianteira fechada)

- **Tipo:** Grade — ausência · **Região/estilo:** Global (EV) · **Época:** 2016 em diante
- **Exemplo real:** Tesla Model 3 (foto) — dianteira totalmente lisa; Audi e-tron GT — singleframe fechado na cor da carroceria

Dianteira lisa, sem abertura de grade: o EV não precisa de grande fluxo de ar para o radiador, então a “grade” vira painel fechado na cor da carroceria, com entradas discretas no para-choque para bateria/freios. Nariz contínuo e limpo, só com faróis e emblema. Menos arrasto + linguagem visual própria do elétrico.

**Características/dimensões:** Não aplicável (ausência de peça) — registrar grille: none/closed no gerador

**Imagem:** [G5-sem-grade-ev-dianteira-fechada.jpg](img/G5-sem-grade-ev-dianteira-fechada.jpg) — Tesla Model 3 — dianteira lisa, sem grade. (Foto: DriveSpark — busca de imagens, 2026-12-05; página-fonte: https://www.drivespark.com/four-wheelers/2017/tesla-model-3-production-to-start-in-july-020761.html)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P0
- Reutiliza: car.grilleStyle=closed · powertrain.type=electric · preset “elétrico-urbano” já usa grade fechada
- Parâmetros propostos: — (nenhum parâmetro novo necessário)
- Nota: Já implementado e em preset. É o caso de referência de que a ausência de peça também é uma escolha de gramática.
- Fontes de texto: https://paultan.org/2021/02/10/2021-audi-e-tron-gt-quattro-rs-e-tron-gt-debuts-two-motors-up-to-646-ps-0-100-in-3-3s-487-km-range/

### P1 — Para-choque cromado clássico

- **Tipo:** Para-choque — lâmina de aço · **Região/estilo:** Americano · **Época:** 1940–1973
- **Exemplo real:** Chevrolet Bel Air conversível 1955 (foto); Pontiac Safari wagon 1957; Cadillac Eldorado 1955

Lâmina de aço pesada cromada, separada da carroceria, muitas vezes com “bumperettes”/protetores. Barra horizontal brilhante, às vezes em duas peças com grade integrada. Absorvia impactos de baixa velocidade e protegia a carroceria; nos anos 1950 virou também ornamento — cada vez maior e mais decorativo. Sumiu com as normas de para-choque 5 mph (1973–74, EUA) e os para-choques integrados.

**Características/dimensões:** Sem medidas publicadas — sem fonte / proposto (altura típica da lâmina ~100–180 mm); norma 5 mph = 8 km/h (fonte)

**Imagem:** [P1-para-choque-cromado-classico.jpg](img/P1-para-choque-cromado-classico.jpg) — Chevrolet Bel Air conversível 1955 — dianteira cromada. (Foto: Houston Exotics / Motorcars)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P1
- Reutiliza: car.bumperStyle=chrome / vintage-bar · BUMPER_HEIGHT 0,18 (literal atual)
- Parâmetros propostos: car.bumperHeightMm (120–260 mm, default 180) · car.bumperProudMm (0–60 mm, default 18)
- Nota: A forma existe; altura e projeção são literais em details.ts. Viram parâmetro com default = valor atual: nenhum preset muda.
- Fontes de texto: https://en.wikipedia.org/wiki/Bumper_(car)

### P2 — Para-choque integrado + splitter / air dam

- **Tipo:** Para-choque — integrado plástico · **Região/estilo:** Global · **Época:** 1980 em diante
- **Exemplo real:** VW Tiguan Mk3 (2024–) com splitter dianteiro (foto, peça aftermarket); Porsche 911 com “chin spoiler” desde 1976

Para-choque embutido na carroceria (plástico pintado, com espuma absorvedora por dentro), sem lâmina aparente. Na parte inferior: splitter — extensão plana horizontal que cria área de alta pressão acima e baixa pressão abaixo, gerando downforce dianteiro; air dam — tira vertical que desvia o ar para os lados, reduzindo o fluxo sob o carro (menos lift e arrasto). Padrão de quase todos os carros desde os anos 1980–90.

**Características/dimensões:** Avanço do splitter ~50–150 mm à frente do para-choque — sem fonte / proposto; altura do air dam varia com a suspensão

**Imagem:** [P2-para-choque-integrado-splitter-air-dam.jpg](img/P2-para-choque-integrado-splitter-air-dam.jpg) — Splitter dianteiro preto brilhante (VW Tiguan Mk3) — foto de produto. (Foto: Gravity Performance — foto de produto)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P0
- Reutiliza: car.bumperStyle=body-color / tuner-splitter · car.frontBumperLengthMm (proposto)
- Parâmetros propostos: car.frontBumperLengthMm (−25…+60 mm) e car.frontBumperCurvaturePct (−0,4…+1%) — DrivAerNet++, default 0
- Nota: Os dois deltas do pacote P0-4 são exatamente “comprimento e curvatura do para-choque dianteiro”: custo baixo, fonte verificada (tabela DrivAerNet++).
- Fontes de texto: https://www.formula1-dictionary.net/f1-front-splitter-air-dam/ · https://en.wikipedia.org/wiki/Bumper_(car)

### P3 — Para-choque off-road com guincho

- **Tipo:** Para-choque — aço tubular/chapa · **Região/estilo:** Americano (off-road) · **Época:** 1976 em diante
- **Exemplo real:** Rugged Ridge Double-X Striker — para-choque de aço para Jeep CJ 1976–86 e Wrangler 1987–2018 (foto de produto)

Para-choque de aço tubular ou chapa grossa, estreito e alto, com suporte para guincho elétrico no centro, ganchos/manilhas de reboque (D-rings), pontos para faróis auxiliares e, às vezes, proteção de grade (bull bar/stinger). Estrutura angulosa e exposta, sem pintura de carroceria. Proteção em trilha, ângulo de ataque maior e autorresgate com guincho.

**Características/dimensões:** Sem medidas publicadas localizadas — sem fonte / proposto (largura ≈ largura do chassi; guincho típico 8.000–12.000 lb — proposto, a verificar)

**Imagem:** [P3-para-choque-off-road-com-guincho.jpg](img/P3-para-choque-off-road-com-guincho.jpg) — Para-choque de aço Double-X Striker com suporte de guincho — foto de produto. (Foto: Wundercarparts / Rugged Ridge — foto de produto)

- Viabilidade: Média · Complexidade: Média · Prioridade: P2
- Reutiliza: car.bumperStyle (nenhum cobre aço exposto com guincho) · car.cladding=full
- Parâmetros propostos: car.bumperStyle += off-road-winch · acessório guincho como primitiva (caixa + tambor) no socket do para-choque
- Nota: É uma forma nova de para-choque + um acessório. A geometria é simples (chapa angulosa), mas não compartilha nada com os 5 estilos atuais — extensão de enum com primitiva própria.

### R1 — Retrovisor de haste clássica / integrado na porta

- **Tipo:** Retrovisor — espelho · **Região/estilo:** Global · **Época:** 1950 em diante
- **Exemplo real:** Clássicos americanos/europeus 1950–60 (haste no para-lama, foto); qualquer sedã atual (integrado na porta)

Espelho externo sobre haste ou base. Haste clássica: haste fina cromada fixada no para-lama ou na base da coluna A, espelho pequeno redondo/oval, ajuste manual (anos 1950–70). Integrado na porta: carcaça aerodinâmica com ajuste elétrico, pisca e rebatimento (padrão desde os anos 1980–90). Carcaça + espelho plano/convexo para visão traseira lateral.

**Características/dimensões:** Sem medidas publicadas — sem fonte / proposto (largura total do espelho ~150–220 mm)

**Imagem:** [R1-retrovisor-de-haste-classica-integrado-na-porta.jpg](img/R1-retrovisor-de-haste-classica-integrado-na-porta.jpg) — Retrovisor clássico cromado sobre haste. (Foto: Pexels)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P0
- Reutiliza: car.mirrors (liga/desliga) · car.mirrorStyle=classic / aero (os 2 estilos atuais)
- Parâmetros propostos: car.mirrorRotationDegrees (−20…+20°) · car.mirrorTranslateXMm (−10…+20 mm) · car.mirrorTranslateZMm (−5…+10 mm) — DrivAerNet++ itens 8–10
- Nota: Os dois estilos já existem; os três deltas de posição/rotação do pacote DrivAerNet++ dão o ajuste fino com default 0 — pacote P0-4.

### R2 — Retrovisor por câmera (sem espelho)

- **Tipo:** Retrovisor — câmera + telas · **Região/estilo:** Japonês / Europeu · **Época:** 2018 em diante
- **Exemplo real:** Honda e (2020) — 1º com Side Camera Mirror System de série; precedentes: Lexus ES (Japão, 2018) e Audi e-tron (opcional)

O espelho é substituído por uma pequena câmera em haste curta; a imagem vai para telas de 6 pol. nas extremidades do painel. Pod compacto rente à porta, sem vidro. Menos arrasto e ruído de vento, campo de visão maior (normal/largo) e guias de ré na tela. No Honda e: ponto cego −10% (normal) e −50% (largo); arrasto dos espelhos −90%; ganho aerodinâmico total de 3,8%.

**Características/dimensões:** Telas internas de 6 pol. (fonte); tamanho do pod — sem fonte / proposto

**Imagem:** [R2-retrovisor-por-camera-sem-espelho.jpg](img/R2-retrovisor-por-camera-sem-espelho.jpg) — Honda e — o sistema de retrovisores por câmera. (Foto: Actualidad Motor)

- Viabilidade: Média · Complexidade: Média · Prioridade: P2
- Reutiliza: car.mirrorStyle (classic/aero) — nenhum é câmera · interior sem telas parametrizadas
- Parâmetros propostos: car.mirrorStyle += camera-pod · telas internas dependem do subsistema cockpit (interior.*)
- Nota: O pod externo é uma terceira forma de retrovisor (fácil); as telas internas dependem do cockpit parametrizado, que ainda não existe — por isso o pacote é P2.
- Fontes de texto: https://carbuzz.com/news/honda-s-coolest-new-car-ditches-ordinary-side-mirrors · https://www.autoblog.com/news/honda-e-ev-to-get-camera-side-mirrors

### D1 — Porta convencional (dobradiça dianteira)

- **Tipo:** Porta — padrão · **Região/estilo:** Global · **Época:** Todas
- **Exemplo real:** Qualquer sedã/hatch atual (a foto é genérica; modelo não identificado na fonte)

Porta com dobradiça na coluna A (dianteira), que abre para fora girando ~60–70°. Painel com janela, maçaneta e forro. É o acesso padrão: o vento empurra a porta para fechar se ela abrir em movimento — o motivo de segurança que a tornou universal. Aparece em 2 ou 4 portas, em qualquer carroceria.

**Características/dimensões:** Sem medidas publicadas — sem fonte / proposto (porta dianteira ~900–1.100 mm; traseira ~700–900 mm)

**Imagem:** [D1-porta-convencional-dobradica-dianteira.jpg](img/D1-porta-convencional-dobradica-dianteira.jpg) — Porta convencional aberta — dobradiça dianteira. (Foto: CarParts.com — blog)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P0
- Reutiliza: car.doorCount (2/3/4/5) · portas como painéis recortados do mesmo loft, fresta de 5 mm · car.handleStyle=pull/flush · validações CAR_REAR_DOOR_TOO_SHORT e CAR_DOORS_PAST_CABIN
- Parâmetros propostos: car.doorHandleXFrac / doorHandleZMm / doorHandleThicknessMm (deltas DrivAerNet++) · car.shutLineGapMm (3–8 mm, default 5)
- Nota: É o diferencial do motor: painéis recortados do mesmo loft com frestas alinhadas, já testado. Os deltas de maçaneta e a fresta parametrizável completam o pacote P0-4.
- Fontes de texto: https://en.wikipedia.org/wiki/Suicide_doors

### D2 — Porta suicida / coach door

- **Tipo:** Porta — dobradiça traseira · **Região/estilo:** Americano / luxo · **Época:** 1961 em diante
- **Exemplo real:** Lincoln Continental 1961–1969 (o ícone, foto); Rolls-Royce Phantom (2003–) e Cullinan (2018) — “coach doors” no luxo atual

Porta articulada na traseira (abre “de trás para a frente”), geralmente a traseira de um sedã 4 portas, combinada com dianteiras convencionais — abertura central ampla, sem coluna B aparente. Entrada/saída cerimonial e facilitada. O apelido vem do risco histórico: o vento arrancava a porta em movimento, na era pré-cinto; hoje só existe com trava de segurança e intertravamento com a porta dianteira.

**Características/dimensões:** Sem medidas publicadas — sem fonte / proposto

**Imagem:** [D2-porta-suicida-coach-door.jpg](img/D2-porta-suicida-coach-door.jpg) — Rolls-Royce Phantom — as coach doors (dobradiça traseira) abertas. (Foto: Tom Hartley Jnr — busca de imagens, 2026-12-05; página-fonte: https://www.tomhartleyjnr.com/es/car/%25stock_status%25/2014/rolls-royce/phantom-vii/rolls-royce-phantom-vii-3/)

- Viabilidade: Baixa · Complexidade: Alta · Prioridade: P2
- Reutiliza: car.doorCount=4 · painéis móveis com pivô (hoje todos na origem do grupo, dobradiça dianteira)
- Parâmetros propostos: car.doorType (conventional/suicide/gullwing/sliding) — exige pivô traseiro por porta
- Nota: O painel já é móvel; o que muda é o pivô e a lógica de abertura/intertravamento. Nova topologia de porta = viabilidade baixa, prioridade P2.
- Fontes de texto: https://en.wikipedia.org/wiki/Suicide_doors · https://carbuzz.com/suicide-doors-origins-of-design/

### D3 — Porta gaivota (gullwing)

- **Tipo:** Porta — articulada no teto · **Região/estilo:** Europeu (esportivo) · **Época:** 1954 em diante
- **Exemplo real:** Mercedes-Benz 300SL (1954–1957) — 1º carro de produção com gullwing (foto); SLS AMG (2010); DeLorean DMC-12 (1981)

Porta articulada no teto, que abre para cima como as asas de uma gaivota; o painel inclui parte do teto e da lateral. Nasceu por necessidade estrutural — o chassi tubular do 300SL tinha soleiras tão altas que portas comuns eram inviáveis. Virou ícone de design; exige espaço vertical para abrir.

**Características/dimensões:** Sem medidas publicadas — sem fonte / proposto

**Imagem:** [D3-porta-gaivota-gullwing.jpg](img/D3-porta-gaivota-gullwing.jpg) — Mercedes-Benz 300SL “Gullwing” 1955. (Foto: Wikimedia Commons — busca de imagens, 2026-12-05; página-fonte: https://luufotolia.web.app/230800-mercedes-flugelturen.html)

- Viabilidade: Baixa · Complexidade: Alta · Prioridade: P2
- Reutiliza: car.roofType (o painel incluiria parte do teto — hoje teto e porta são painéis separados)
- Parâmetros propostos: car.doorType=gullwing — painel porta+teto unificado com pivô no teto
- Nota: É o tipo de porta mais invasivo: funde dois painéis hoje separados (porta e teto) num só com pivô novo. P2, junto com os demais doorType.
- Fontes de texto: https://www.capitalone.com/cars/learn/finding-the-right-car/the-spotters-guide-to-10-unconventional-car-doors/3207

### D4 — Porta tesoura / borboleta

- **Tipo:** Porta — scissor / butterfly · **Região/estilo:** Italiano / supercarros · **Época:** 1974 em diante
- **Exemplo real:** Tesoura: Lamborghini Countach (1974–1990) — 1º de produção (foto: Aventador). Borboleta: Toyota Sera (1990), McLaren F1 (1992), Maserati MC20 (2020)

Tesoura (scissor): dobradiça na base da coluna A; a porta gira verticalmente para cima, quase sem abrir para o lado — cabe em vaga apertada e permite espiar para trás ao dar ré (essencial no Countach, de visibilidade traseira péssima). Borboleta (butterfly/dihedral): como a tesoura, mas abre também para fora em ângulo, facilitando a entrada no cockpit baixo; parte do teto acompanha.

**Características/dimensões:** Sem medidas publicadas — sem fonte / proposto

**Imagem:** [D4-porta-tesoura-borboleta.jpg](img/D4-porta-tesoura-borboleta.jpg) — Lamborghini Aventador — portas de tesoura abertas. (Foto: Parkers)

- Viabilidade: Baixa · Complexidade: Alta · Prioridade: P2
- Reutiliza: painéis móveis existentes (pivô convencional)
- Parâmetros propostos: car.doorType=scissor/butterfly — pivô vertical na coluna A
- Nota: Mesmo pacote do doorType: a geometria do painel é a mesma, muda o eixo de rotação. Sem demanda de preset, fica em P2.
- Fontes de texto: https://www.carscoops.com/2016/08/the-carscoops-guide-to-supercar-doors/

### D5 — Porta deslizante

- **Tipo:** Porta — sobre trilhos · **Região/estilo:** Japonês / minivans · **Época:** 1980 em diante
- **Exemplo real:** Toyota Alphard / Vellfire (foto); Honda Odyssey; exceção histórica em carro de passeio: Kaiser Darrin 1954 (deslizava para dentro da carroceria)

Porta que corre sobre trilhos para trás, paralela à lateral, em vez de girar. Painel grande, geralmente com janela, que some sobre a lateral traseira. Abertura máxima em vaga apertada e acesso fácil às fileiras traseiras — padrão de minivans e vans.

**Características/dimensões:** Sem medidas publicadas — sem fonte / proposto (largura da abertura ~700–900 mm)

**Imagem:** [D5-porta-deslizante.jpg](img/D5-porta-deslizante.jpg) — Toyota Alphard — operação da porta deslizante. (Foto: Prestige Motorsport)

- Viabilidade: Baixa · Complexidade: Média · Prioridade: P2
- Reutiliza: painéis móveis existentes · car.bodyStyle += minivan (dependência)
- Parâmetros propostos: car.doorType=sliding — movimento de translação sobre trilho, não rotação
- Nota: A deslizante é translação, não rotação: exige um segundo tipo de movimento no sistema de poses. Faz sentido junto com a família minivan (P2).
- Fontes de texto: https://www.capitalone.com/cars/learn/finding-the-right-car/the-spotters-guide-to-10-unconventional-car-doors/3207

### T1 — Teto fixo / sunroof metálico

- **Tipo:** Teto — fixo / solar opaco · **Região/estilo:** Global · **Época:** 1937 em diante
- **Exemplo real:** Nash (1937) — 1º “sunroof” de produção (painel metálico removível); Jaguar Mark VII (1952) — deslizante manual; VW Fusca pré-1965 — lona inteiriça

Fixo: teto de aço contínuo, sem abertura — o padrão. Sunroof clássico: painel opaco (metal ou lona) que desliza/levanta e se remove, revelando o céu; fechado, não deixa passar luz. Abertura retangular sobre os bancos dianteiros: ventilação e luz sem abrir mão da estrutura do teto rígido. Hoje quase todo “sunroof” vendido é de vidro (ver T2).

**Características/dimensões:** Sem medidas publicadas — sem fonte / proposto (abertura típica ~400–800 mm de comprimento)

**Imagem:** [T1-teto-fixo-sunroof-metalico.jpg](img/T1-teto-fixo-sunroof-metalico.jpg) — Teto solar aberto — painel opaco clássico. (Foto: Carmudi — blog)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P1
- Reutiliza: car.roofType=hardtop · car.sunroof=sliding · ROOF_CROWN 0,02 (literal)
- Parâmetros propostos: car.sunroofLengthFrac / sunroofWidthFrac (0,2–0,9 / 0,3–0,9, a calibrar) · car.roofCrownMm (10–40 mm, default 20)
- Nota: Fixo e sunroof já existem como escolhas; falta dimensionar a abertura. A coroa do teto é mais um literal que vira parâmetro barato.
- Fontes de texto: https://en.wikipedia.org/wiki/Panoramic_sunroof

### T2 — Moonroof panorâmico (teto de vidro)

- **Tipo:** Teto — vidro / panorâmico · **Região/estilo:** Global · **Época:** 1973 em diante
- **Exemplo real:** Lincoln Continental Mark IV (1973) — estreia do termo “moonroof”; panorâmico: SUVs/peruas atuais; Tesla Model 3 (foto) — teto todo em vidro preto

Painel de vidro fumê/temperado que desliza e/ou bascula, com cortina interna; deixa entrar luz mesmo fechado. Panorâmico: vidro que cobre a maior parte do teto, da frente ao banco traseiro — o painel dianteiro desliza sobre o traseiro fixo. Luminosidade e sensação de conversível sem perder a rigidez estrutural.

**Características/dimensões:** Sem medidas publicadas — sem fonte / proposto (cobertura ~60–90% do comprimento do teto)

**Imagem:** [T2-moonroof-panoramico-teto-de-vidro.jpg](img/T2-moonroof-panoramico-teto-de-vidro.jpg) — Tesla Model 3 Performance 2020 — teto todo em vidro (a mesma foto ilustra a entrada W2, pelas rodas). (Foto: Dexerto)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P1
- Reutiliza: car.sunroof=panoramic · glazing.tintColor/opacity/frameStyle (o vidro já é parametrizado)
- Parâmetros propostos: car.sunroofLengthFrac / sunroofWidthFrac · base.glassRoughness (0,0–0,05 limpo; IOR 1,52)
- Nota: O panorâmico existe como escolha e o vidro tem material próprio; dimensionar a cobertura e expor o roughness do vidro completam a entrada.
- Fontes de texto: https://www.cargurus.com/Cars/articles/moonroof-vs-sunroof

### T3 — Targa / conversível (soft-top e hardtop)

- **Tipo:** Teto — removível / retrátil · **Região/estilo:** Europeu / global · **Época:** 1965 em diante
- **Exemplo real:** Porsche 911 Targa (foto, 1966) — patente ago 1965, lançado em 1966; nome da corrida Targa Florio. Hardtop retrátil: Mercedes-Benz SLK

Targa: semiconversível — painel removível sobre os bancos dianteiros + arco de segurança fixo atrás dos ocupantes + vidro traseiro fixo. Conversível soft-top: capota de tecido dobrável (manual ou elétrica) que some no porta-malas; hardtop retrátil: teto rígido que se dobra em módulos. A targa nasceu do medo de que os EUA banissem os conversíveis nos anos 1960 — banimento que nunca aconteceu.

**Características/dimensões:** Sem medidas publicadas — sem fonte / proposto

**Imagem:** [T3-targa-conversivel-soft-top-e-hardtop.jpg](img/T3-targa-conversivel-soft-top-e-hardtop.jpg) — Porsche 911 Targa 1966 — o arco de aço inox escovado. (Foto: Supercars.net)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P1
- Reutiliza: car.roofType=targa / convertible-open / convertible-soft / open-cockpit — 4 das 5 escolhas atuais são tetos abertos
- Parâmetros propostos: car.roofHeightMm (delta DrivAerNet++ −60…+90 mm) para a altura do arco/teto
- Nota: É o grupo de teto mais bem coberto do schema: targa e conversíveis já são roofType. O delta de altura do teto (P0-4) separa altura do teto de altura total.
- Fontes de texto: https://www.autoblog.com/features/the-porsche-911-targa-exists-for-this-weird-reason · https://www.motorbiscuit.com/targa-top/

### W1 — Roda de aço (steel wheel)

- **Tipo:** Roda — aço estampado + calota · **Região/estilo:** Global · **Época:** 1930–1960 (auge)
- **Exemplo real:** Carros americanos dos anos 1950 com calotas e pneus de faixa branca (foto; modelo não identificado na fonte); hoje, roda básica/estepe de picapes e compactos

Roda estampada em chapa de aço e soldada, geralmente pintada na cor da carroceria e coberta por calota (hubcap) — a “dog dish” (calotinha central) dos anos 1950–60 ou a calota integral cromada. Disco sólido com furos de ventilação e parafusos, sem raios aparentes. Durável, barata e fácil de produzir em massa; pesada. Padrão de quase todos os carros 1930–1960.

**Características/dimensões:** Aros típicos 13–16 pol. em clássicos; 15–17 pol. em utilitários atuais — sem fonte / proposto para as faixas

**Imagem:** [W1-roda-de-aco-steel-wheel.jpg](img/W1-roda-de-aco-steel-wheel.jpg) — Clássico dos anos 1950 — pneu de faixa branca e roda de aço com calota. (Foto: Fine Art America — Dean Ferreira)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P0
- Reutiliza: wheels.rimStyle=steel-plain / steel-hubcap · wheels.whitewall (bool) · wheels.rimDiameterInches 12–20
- Parâmetros propostos: wheels.whitewallWidthMm (19–127 mm por era: 1920s–30s 102–127; 1940s–50s 64–76; 1957: 25; 1962+: 19–25 — Wikipedia, verificado)
- Nota: A roda de aço já tem dois estilos próprios no enum. A faixa branca é o refinamento óbvio: hoje é liga/desliga; a largura por era tem fonte e muda completamente a leitura do clássico.
- Fontes de texto: https://en.wikipedia.org/wiki/Alloy_wheel

### W2 — Roda de liga leve (alloy wheel)

- **Tipo:** Roda — alumínio fundido/forjado · **Região/estilo:** Global · **Época:** 1970 em diante
- **Exemplo real:** Tesla Model 3 Performance 2020 (foto — multi-raios); Audi e-tron GT — aros 19–21 pol.

Roda fundida ou forjada em alumínio (ou magnésio), com desenho aberto em raios — 5 raios, multi-raios, turbina, estrela etc. Aro com raios visíveis e parafusos expostos; acabamento em metal aparente, pintado ou diamantado. Mais leve que o aço (menor massa não suspensa), dissipa melhor o calor dos freios e permite desenhos complexos. A liga de magnésio (“mag wheel”, anos 1960) era leve mas frágil; o alumínio dominou a partir dos anos 1970–80; o forjado é o topo atual.

**Características/dimensões:** Aros 15–23 pol. conforme o segmento — sem fonte / proposto para a faixa geral; e-tron GT: 19–21 pol. (fonte)

**Imagem:** [W2-roda-de-liga-leve-alloy-wheel.jpg](img/W2-roda-de-liga-leve-alloy-wheel.jpg) — Tesla Model 3 Performance 2020 — rodas de liga multi-raios (mesma foto da entrada T2). (Foto: Dexerto)

- Viabilidade: Alta · Complexidade: Média · Prioridade: P1
- Reutiliza: wheels.rimStyle (five-spoke / split-spoke / multi-spoke / mesh / aero-turbofan / deep-dish) · wheels.spokeCount · rimFinish / rimColor / rimDepth
- Parâmetros propostos: wheels.offsetEtMm (−20…+45 mm) · defaults de spokeCount por estilo (mesh ~20–30 cruzamentos; multi 10–20; split 5×2)
- Nota: O desenho está coberto; a postura, não: sem ET, a roda de liga nunca fica flush no arco. É o gap crítico G4 aplicado ao estilo mais comum do catálogo.
- Fontes de texto: https://en.wikipedia.org/wiki/Alloy_wheel

### W3 — Roda de raios (wire spoke)

- **Tipo:** Roda — raios de aço tensionados · **Região/estilo:** Europeu (luxo/esporte) · **Época:** 1950–1960 (auge)
- **Exemplo real:** Jaguar E-Type (anos 1960) e Ferraris clássicas com rodas Borrani; foto: clássico de leilão com rodas de raios (modelo não identificado na fonte)

Aro (alumínio ou aço) ligado ao cubo por dezenas de raios finos de aço tensionados, herdado das bicicletas. Teia de raios cruzados, com cubo central e porca borboleta (knock-off) nos clássicos. Leve para a época e ótima para resfriar os freios, mas exige manutenção (aperto dos raios). Símbolo dos esportivos europeus de luxo dos anos 1950–60.

**Características/dimensões:** Número de raios tipicamente 48–72 por roda — sem fonte / proposto nesta entrada; a PHASE2 registra wire 40–72 como faixa verificada para defaults de spokeCount

**Imagem:** [W3-roda-de-raios-wire-spoke.jpg](img/W3-roda-de-raios-wire-spoke.jpg) — Clássico de leilão com rodas de raios (wire spoke). (Foto: RM Sotheby's)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P1
- Reutiliza: wheels.rimStyle=wire-classic · wheels.spokeCount (livre)
- Parâmetros propostos: default de spokeCount para wire (40–72) na tabela de defaults por estilo
- Nota: O estilo wire já existe no enum de 9 aros; falta só o default de contagem de raios por estilo para o sorteio não gerar wire com 5 raios.

## 3 · Interiores

### 1.1 — Painel metálico minimalista

- **Tipo:** Painel — chapa pintada/cromada · **Região/estilo:** Americano / Europeu · **Época:** 1950–1960
- **Exemplo real:** Chevrolet 150 1956 (foto) — velocímetro triangular 0–120 mph, mostradores BATTERY / GASOLINE / TEMPERATURE / OIL PSI

Painel em chapa de metal pintada (frequentemente na cor da carroceria) ou com apliques cromados, formato horizontal simples e simétrico. Instrumentação concentrada num velocímetro grande e redondo (ou triangular) com mostradores menores de combustível, temperatura, óleo e bateria, todos com aros cromados. Poucos botões: luzes, limpador e ignição com chave; rádio opcional no centro; porta-luvas com tampa e fecho cromado. Sem console central — o assoalho é livre. Materiais: aço pintado, cromo, baquelite.

**Imagem:** [I11-painel-metalico-minimalista.jpg](img/I11-painel-metalico-minimalista.jpg) — Chevrolet 150 1956 — painel metálico com velocímetro triangular. (Foto: MotorTrend / Hot Rod)

- Viabilidade: Baixa · Complexidade: Média · Prioridade: P1
- Reutiliza: — (nenhum parâmetro de painel existe; o interior é posicionado por frações do layout)
- Parâmetros propostos: interior.dashboardStyle=retro · interior.clusterType=analog-dials · interior.dashboardMaterial (metal pintado/cromo)
- Nota: O cockpit inteiro é um subsistema novo (cockpit v1, já no ROADMAP). O painel metálico é o estilo “retro” da enumeração proposta — barato como geometria (caixa + mostradores), caro como sistema (depende do H-point).

### 1.2 — Painel plástico analógico

- **Tipo:** Painel — plástico texturizado · **Região/estilo:** Europeu / global · **Época:** 1970–1980
- **Exemplo real:** Citroën GS 1974 (foto) — velocímetro 0–200 km/h, tacômetro VDO, relógio analógico, volante de 2 raios

Painel em plástico preto ou marrom texturizado (grão de couro), com capota acolchoada sobre o cluster. Instrumentos analógicos em fileira: velocímetro grande, tacômetro, temperatura, combustível, amperímetro e relógio analógico, com agulhas laranja ou brancas. Centro com rádio AM (depois AM/FM e toca-fitas), climatização por alavancas deslizantes (sliders) e botões retangulares; acendedor de cigarros redondo. Materiais: ABS/plástico texturizado, vinil, cromo escasso.

**Imagem:** [I12-painel-plastico-analogico.jpg](img/I12-painel-plastico-analogico.jpg) — Citroën GS 1974 — painel plástico analógico e volante de 2 raios. (Foto: Car and Classic)

- Viabilidade: Baixa · Complexidade: Média · Prioridade: P1
- Reutiliza: — (idem: sem parâmetros de cockpit)
- Parâmetros propostos: interior.dashboardStyle=analog · interior.dashboardMaterial=plastic-textured (PBR: roughness 0,70–0,90 — PHASE2, verificado)
- Nota: O material tem valor PBR verificado (plástico preto texturizado 0,70–0,90), então o estilo 70–80 é sobretudo uma troca de material + cluster analógico no cockpit v1.

### 1.3 — Painel 1990–2000

- **Tipo:** Painel — plástico moldado + eletrônica inicial · **Região/estilo:** Global · **Época:** 1990–2000
- **Exemplo real:** Volkswagen Corrado SLC 1992 (foto) — rádio/CD, HVAC com seletor 1–4 e slider azul→vermelho, botões BRAKE/ABS

Painel em plástico moldado em duas cores (cinza + preto), com formas arredondadas/orgânicas substituindo os ângulos dos anos 80. Cluster analógico com iluminação verde ou âmbar e hodômetro digital parcial; centro com rádio/CD, climatização manual por botões giratórios e sliders com ícones iluminados; airbag do motorista comum no fim da década; difusores integrados. Primeiros computadores de bordo com displays pequenos.

**Imagem:** [I13-painel-19902000.jpg](img/I13-painel-19902000.jpg) — Volkswagen Corrado SLC 1992 — painel moldado dos anos 1990. (Foto: German Cars For Sale Blog — busca de imagens, 2026-12-05; página-fonte: https://germancarsforsaleblog.com/1992-volkswagen-corrado-slc-2/)

- Viabilidade: Baixa · Complexidade: Média · Prioridade: P1
- Reutiliza: car.era=nineties (a era existe para o exterior; o interior não a consome)
- Parâmetros propostos: interior.dashboardStyle=analog (variante 90s) · interior.clusterType=analog-dials
- Nota: A era já é parâmetro do carro — o cockpit v1 deve consumi-la para trocar o painel junto com o exterior, em vez de criar um segundo seletor de época.

### 1.4 — Painel 2010 com tela central

- **Tipo:** Painel — infotainment touchscreen · **Região/estilo:** Global · **Época:** 2010–2019
- **Exemplo real:** Nissan Teana L33 2013–2015 (foto, com central multimídia de reposição) — tela + climatização dual; Nissan GT-R R35 — display de telemetria

Painel com tela central embutida ou flutuante (7–10 pol. típico), cercada por botões físicos de atalho e ar-condicionado de duas zonas com displays digitais. Cluster ainda analógico com display multifunção no meio, ou já digital parcial. Materiais: plástico soft-touch, apliques prateados ou piano black, couro no topo nos premium. Comandos no volante (áudio, telefone, piloto automático) viram padrão; USB e Bluetooth substituem o CD. Observação: a foto mostra uma central aftermarket instalada num Teana — o layout (tela + climatização dual abaixo) é o representativo da era.

**Características/dimensões:** Sem fonte para tamanhos de tela típicos — não informar valores como fato (a faixa 7–10 pol. é a descrição de época da pesquisa)

**Imagem:** [I14-painel-2010-com-tela-central.jpg](img/I14-painel-2010-com-tela-central.jpg) — Nissan Teana L33 — tela central (central multimídia de reposição) e climatização dual. (Foto: Gazer / Vnedorognik)

- Viabilidade: Baixa · Complexidade: Média · Prioridade: P1
- Reutiliza: — (sem cockpit parametrizado)
- Parâmetros propostos: interior.dashboardStyle=digital · interior.screenSizeInches (0–17 pol, 0 = sem tela — faixa a calibrar)
- Nota: A tela central é o marco da era: no cockpit v1, screenSizeInches é o parâmetro que liga/desliga a era 2010 — com 0, o painel volta a ser analógico.

### 1.5 — Painel 2020 full-width / minimalista EV

- **Tipo:** Painel — telas de ponta a ponta · **Região/estilo:** Global (EV/premium) · **Época:** 2020 em diante
- **Exemplo real:** Tesla Model 3 2020 (foto) — tela central única, faixa de madeira, sem cluster; Mercedes-Benz EQS 2022 — MBUX Hyperscreen

Painel quase sem botões: uma faixa horizontal limpa (madeira, tecido ou alumínio) e uma única tela central grande que concentra navegação, climatização, mídia e ajustes; sem cluster atrás do volante em muitos EVs (a velocidade vai para a tela central). No extremo premium, a tela cobre o painel inteiro de coluna A a coluna A. Materiais: vidro, OLED, madeira clara, couro vegano, alumínio escovado; iluminação ambiente em LED.

**Características/dimensões:** MBUX Hyperscreen (verificado): 56 pol. de largura total, 377 pol² de área de tela; telas de 12,3 pol. (motorista), 17,7 pol. (central) e 12,3 pol. (passageiro); 8 núcleos de CPU, 24 GB de RAM

**Imagem:** [I15-painel-2020-full-width-minimalista-ev.jpg](img/I15-painel-2020-full-width-minimalista-ev.jpg) — Tesla Model 3 2020 — painel minimalista com tela central única. (Foto: cinch)

- Viabilidade: Baixa · Complexidade: Média · Prioridade: P2
- Reutiliza: powertrain.type=electric (o contexto EV existe; o painel, não)
- Parâmetros propostos: interior.dashboardStyle=minimalist · interior.screenSizeInches até 17+ · faixa full-width como variante
- Nota: É o extremo do cockpit v1: uma superfície de vidro contínua. Geometricamente simples (um painel + telas), mas só faz sentido depois do H-point e do volante parametrizados.
- Fontes de texto: https://media.mbusa.com/download-media/34518 · https://www.motorauthority.com/news/1130737_mercedes-benz-eqs-to-debut-full-dash-mbux-hyperscreen-infotainment-system

### 2.1 — Volante de aro fino clássico

- **Tipo:** Volante — aro fino, 3 raios · **Região/estilo:** Americano / Europeu · **Época:** 1940–1970
- **Exemplo real:** Clássicos americanos e europeus 1950–60 (foto: volante creme de aro fino; variante em madeira com 3 raios cromados)

Aro grande e fino (diâmetro tipicamente maior que os modernos, para dar alavanca sem direção assistida), em madeira, baquelite ou metal pintado, com 3 raios finos cromados convergindo para um botão de buzina central redondo. Sem airbag, sem botões: a buzina é o único comando. Pegada esbelta, acabamento brilhante.

**Características/dimensões:** Sem fonte — diâmetro não verificado nesta rodada; a faixa verificada na PHASE2 para volantes em geral é 340–360 mm (prática moderna) e SAE classe A <450 mm / classe B 450–560 mm

**Imagem:** [I21-volante-de-aro-fino-classico.jpg](img/I21-volante-de-aro-fino-classico.jpg) — Volante clássico de aro fino — creme, com mostradores ao fundo. (Foto: Collector Car Leaders)

- Viabilidade: Média · Complexidade: Média · Prioridade: P1
- Reutiliza: — (o volante existe na geometria, mas não é parâmetro)
- Parâmetros propostos: interior.steeringWheelStyle=2-spoke-retro/banjo (e aro fino como variante) · interior.steeringWheelDiameterMm (SAE) · interior.steeringWheelAngleDegrees (20–40°, SAE H18)
- Nota: Parametrizar o volante é expor o que já é desenhado: diâmetro, ângulo e estilo. O aro fino clássico é a variante “retro” — depende do cockpit v1, não de geometria nova.

### 2.2 — Volante 3 raios esportivo

- **Tipo:** Volante — esportivo em couro · **Região/estilo:** Global · **Época:** 1970 em diante
- **Exemplo real:** Volante esportivo BMW série F (foto de produto OEM) — couro preto, costura vermelha, paddle shifters metálicos atrás dos raios

Aro grosso revestido em couro (frequentemente perfurado nas posições 10h–2h), com 3 raios: um inferior e dois laterais. Centro compacto com emblema da marca; nas versões modernas, botões multifunção nos raios, borboletas de câmbio (paddle shifters) atrás e costura contrastante. Pode ter base achatada (flat-bottom) em esportivos. Observação: a foto é de produto, com o volante fora do carro e sem o módulo de airbag instalado.

**Imagem:** [I22-volante-3-raios-esportivo.jpg](img/I22-volante-3-raios-esportivo.jpg) — Volante esportivo BMW série F — couro, costura vermelha e paddles (foto de produto, fora do carro). (Foto: eBay / kfz-teile-kaufen.de — foto de produto)

- Viabilidade: Média · Complexidade: Média · Prioridade: P1
- Reutiliza: — (sem parâmetros de volante)
- Parâmetros propostos: interior.steeringWheelStyle=3-spoke · paddle shifters como sub-opção · botões no volante (ver entrada I83)
- Nota: O 3 raios é o default natural do cockpit v1. Paddles e botões são sub-geometrias pequenas sobre o mesmo aro.

### 2.3 — Volante com airbag (cubo SRS)

- **Tipo:** Volante — era do airbag · **Região/estilo:** Global · **Época:** 1981 em diante
- **Exemplo real:** Fato verificado: 1º airbag de motorista em série — Mercedes-Benz Classe S (W126), opcional em 1981 por 1.525,50 marcos. Foto: volante Ford anos 1990 com “SRS AIRBAG” gravado no cubo

Volante com cubo central volumoso que abriga o airbag do motorista, com a inscrição “SRS AIRBAG” no centro — tipicamente 4 raios (dois superiores, dois inferiores) nos sedãs 1990–2010. Aro em couro ou vinil, botões de buzina nas laterais do cubo e, nas versões mais novas, controles de áudio e piloto automático nos raios. O cubo grande é a marca visual da era do airbag: antes dele, os cubos eram pequenos. O airbag inicial Mercedes tinha volume de 60 a 70 litros; virou série em todos os Mercedes em 1992 (passageiro em 1994).

**Características/dimensões:** Volume do airbag inicial: 60–70 L (fonte verificada, primeiros airbags Mercedes)

**Imagem:** [I23-volante-com-airbag-cubo-srs.jpg](img/I23-volante-com-airbag-cubo-srs.jpg) — Volante Ford anos 1990 — cubo volumoso com “SRS AIRBAG” gravado. (Foto: Auto.ae — busca de imagens, 2026-12-05)

- Viabilidade: Média · Complexidade: Baixa · Prioridade: P1
- Reutiliza: — (sem parâmetros de volante)
- Parâmetros propostos: interior.steeringWheelStyle=4-spoke · cubo com volume como variante de estilo (não é parâmetro físico)
- Nota: Visualmente é uma troca de cubo + raios sobre o mesmo aro: a variante mais barata do pacote de volantes do cockpit v1.
- Fontes de texto: https://500sec.com/the-airbag-anniversary-of-a-lifesaver/ · https://www.automotiveworld.com/?p=322241

### 2.4 — Volante yoke (manche)

- **Tipo:** Volante — yoke / “borboleta” · **Região/estilo:** Americano (EV) · **Época:** 2021 em diante
- **Exemplo real:** Tesla Model S/X reestilizados (anunciados em 27 jan 2021); em jan 2023 a Tesla voltou a oferecer o volante redondo — o yoke virou opcional

Volante sem a parte superior (e sem a inferior, no caso Tesla): formato retangular/“borboleta”, inspirado em manche de avião e carros de corrida. Sem hastes atrás: setas, farol alto, buzina, limpador e piloto automático passam para botões de toque capacitivo e dois scrolls nos raios; a seleção de marcha é feita na tela. Polêmico: dificulta manobras de giro completo (balizas, retornos) por não haver onde segurar em cima.

**Imagem:** [I24-volante-yoke-manche.jpg](img/I24-volante-yoke-manche.jpg) — Tesla Model S/X — o yoke e seus botões de toque. (Foto: MotorBiscuit; página-fonte: http://www.bmwfaq.com/threads/tesla-recorre-620-km-completamente-solo-ultima-actualizacion-del-fsd-haters-del-electrico-welcome-back.1072027/latest)

- Viabilidade: Média · Complexidade: Baixa · Prioridade: P2
- Reutiliza: — (sem parâmetros de volante)
- Parâmetros propostos: interior.steeringWheelStyle=yoke · botões capacitivos como detalhe do estilo
- Nota: O yoke é só um contorno diferente de aro (cortar o topo) — implementação barata, demanda baixa: P2 dentro do pacote de estilos de volante.
- Fontes de texto: https://www.carscoops.com/2021/01/teslas-reveals-redesigned-model-s-and-x-with-new-interiors-and-a-silly-steering-k-i-t-t-style-steering-wheel/ · https://electrek.co/2021/01/27/tesla-new-steering-wheel-force-touch-buttons-autopilot-sensors/

### 3.1 — Banco bucket (concha individual)

- **Tipo:** Banco — bucket · **Região/estilo:** Global · **Época:** 1960 em diante
- **Exemplo real:** Par de buckets pretos em couro com costura branca (foto de produto); Nissan 300ZX — inserto central perfurado

Assento individual com encosto alto e laterais (bolsters) pronunciadas no encosto e no assento, que “abraçam” o ocupante e seguram o corpo em curvas. Encosto de cabeça integrado ou ajustável, costura em canais verticais, trilhos deslizantes com alavanca de ajuste. Revestimento em couro, tecido ou vinil, com insertos perfurados no centro.

**Características/dimensões:** Faixas verificadas (PHASE2): largura 457–559 mm · profundidade 457–610 mm (ideal ~457 mm) — o gerador atual deriva largura ≤520 mm e fixa profundidade 500–520 mm, dentro da faixa

**Imagem:** [I31-banco-bucket-concha-individual.jpg](img/I31-banco-bucket-concha-individual.jpg) — Par de bancos bucket em couro preto — foto de produto. (Foto: TJAM Auto — foto de produto)

- Viabilidade: Alta · Complexidade: Média · Prioridade: P1
- Reutiliza: seating.frontStyle=bucket · seating.upholstery · seating.color · largura derivada (≤520 mm)
- Parâmetros propostos: seating.hPointHeightMm (gap crítico) · seating.seatWidthMm / seatDepthMm como parâmetros · seating.backrestAngleDegrees (20–25°)
- Nota: O bucket já é o estilo padrão. O que falta não é o banco — é onde ele fica: sem H-point, o bucket nasce ~0,26 m abaixo da posição real num sedã.

### 3.2 — Banco bench (inteiriço dianteiro)

- **Tipo:** Banco — bench · **Região/estilo:** Americano · **Época:** 1940–1990
- **Exemplo real:** Sedãs americanos clássicos e picapes (Chevrolet Impala anos 60, Ford F-150 até os anos 90). Ressalva: a foto obtida é de um banco inteiriço moderno de estofaria, não de um clássico de época

Assento dianteiro contínuo, sem divisão entre motorista e passageiro — acomoda 3 pessoas na frente. Encosto único ou dividido 60/40, estofamento em vinil ou tecido com pregas verticais, sem apoio lateral. Permite o câmbio na coluna (sem console no meio) e era o padrão dos sedãs e picapes americanos até os anos 90.

**Características/dimensões:** Largura verificada (PHASE2): bench 1.270–1.524 mm (50–60 pol.)

**Imagem:** [I32-banco-bench-inteirico-dianteiro.jpg](img/I32-banco-bench-inteirico-dianteiro.jpg) — Banco inteiriço moderno de estofaria — foto de produto (não é um bench clássico de época; ver ressalva na entrada). (Foto: Universal Upholstery — foto de produto)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P1
- Reutiliza: seating.frontStyle=bench — já existe · combina com câmbio na coluna (I62)
- Parâmetros propostos: seating.seatWidthMm para bench (1.270–1.524 mm) · seating.hPointHeightMm
- Nota: O bench já é uma das 3 escolhas de seating. A largura de bench tem faixa verificada e hoje não é representável (a largura derivada é por ocupante, ≤520 mm).

### 3.3 — Banco concha esportiva (shell / racing)

- **Tipo:** Banco — concha rígida · **Região/estilo:** Europeu (competição) · **Época:** 1980 em diante
- **Exemplo real:** Recaro hardback do Porsche 911 GT1 Straßenversion (foto) — casca prateada, couro perfurado, aberturas ovais para o cinto, gaiola visível

Casca rígida (fibra de vidro ou carbono) com estofamento fino, encosto alto com abas laterais agressivas, apoio de cabeça integrado com aberturas ovais para a passagem do cinto de 4/5 pontos e laterais do assento altas que travam quadril e ombros. Sem ajustes elétricos; posição fixa ou trilho simples. Uso em esportivos de pista e versões RS/GT.

**Imagem:** [I33-banco-concha-esportiva-shell-racing.jpg](img/I33-banco-concha-esportiva-shell-racing.jpg) — Recaro hardback do Porsche 911 GT1 Straßenversion — concha com aberturas para o cinto. (Foto: Autoblog.gr / Rennlist; página-fonte: https://rennlist.com/forums/993-forum/803267-seats-showcase-recaro-oem-hardback-bucket-sport-shells-rs-speedster-gt1-gt2-etc-9.html)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P1
- Reutiliza: seating.frontStyle=sport — já existe (a concha é a leitura extrema do sport)
- Parâmetros propostos: seating.backrestHeightMm (550–650 mm acima do H-point; apoio +150–200 mm — faixa de projeto) · aberturas de cinto como detalhe do estilo
- Nota: O estilo sport atual cobre a silhueta; a concha pede só detalhes (aberturas ovais, casca aparente) sobre a mesma geometria.

### 3.4 — Banco com apoio lombar

- **Tipo:** Banco — conforto / lombar ajustável · **Região/estilo:** Global (premium) · **Época:** 1980 em diante
- **Exemplo real:** Sedãs premium (Mercedes Classe S, BMW Série 5). Foto: banco clássico em couro caramelo com alavanca de recline na lateral — o mecanismo lombar é interno e não aparece na foto (imagem ilustrativa)

Banco (bucket ou poltrona) com suporte lombar ajustável na parte inferior do encosto — almofada inflável ou placa mecânica acionada por botão giratório, alavanca ou controle elétrico, que empurra a região lombar para frente e reduz a fadiga em viagens. Versões premium têm lombar em 4 direções (altura + profundidade) e massagem. Visualmente idêntico a um bucket comum: o diferencial é o mecanismo interno e o controle na lateral do assento. Fonte sobre o mecanismo/história: não localizada nesta rodada — a verificar.

**Imagem:** [I34-banco-com-apoio-lombar.jpg](img/I34-banco-com-apoio-lombar.jpg) — Banco clássico em couro caramelo com alavanca de recline lateral. (Foto: Classic Car Seats)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P2
- Reutiliza: seating.frontStyle=bucket/sport (a base visual é a mesma)
- Parâmetros propostos: — (nenhum parâmetro visual novo: é recurso invisível; no máximo um controle lateral como detalhe)
- Nota: Caso-limite do catálogo: recurso sem assinatura visual. No gerador, não gera parâmetro — no máximo um selo de equipamento. Prioridade mínima por design.

### 3.5 — Banco capitão (minivan, 2ª fileira)

- **Tipo:** Banco — poltrona de 2ª fileira · **Região/estilo:** Global (minivans) · **Época:** 1980 em diante
- **Exemplo real:** Toyota Sienna — poltronas com otomano estendido; Kia Carnival — poltronas com corredor central (foto: poltronas capitão de minivan)

Poltronas individuais da segunda fileira de minivans, com apoios de braço dos dois lados, encosto reclinável, trilhos no assoalho e, nas versões de luxo, apoio de pernas tipo otomano e aquecimento/ventilação. Deixam um corredor central livre para o acesso à terceira fileira. Revestimento em couro ou tecido, com cinto integrado.

**Imagem:** [I35-banco-capitao-minivan-2a-fileira.jpg](img/I35-banco-capitao-minivan-2a-fileira.jpg) — Poltronas capitão de 2ª fileira com mesa dobrável — minivan. (Foto: San Diego Union-Tribune / LA Times)

- Viabilidade: Baixa · Complexidade: Média · Prioridade: P2
- Reutiliza: seating.frontStyle=bucket (a poltrona é um bucket largo) — mas não há 2ª fileira parametrizada
- Parâmetros propostos: seating.rearStyle=bucket-pair · seating.rowCount=2/3 · apoios de braço/otomano como detalhes
- Nota: Depende de duas coisas que não existem: fileira traseira parametrizada e (para a minivan completa) o bodyStyle minivan. Pacote P2.

### 3.6 — Banco traseiro rebatível

- **Tipo:** Banco — encosto 60/40 rebatível · **Região/estilo:** Global (hatch/perua/SUV) · **Época:** 1970 em diante
- **Exemplo real:** Volkswagen Golf e Honda Fit (Magic Seat) são os exemplos clássicos do recurso — modelo/ano específico não verificado em fonte nesta rodada. Foto: banco traseiro rebatido formando piso plano de carga

Banco traseiro com encosto dividido (geralmente 60/40) que rebate para frente sobre o assento, nivelando com o porta-malas e ampliando o volume de carga. Acionado por alavanca ou botão no topo do encosto; em alguns modelos o assento também levanta ou afunda (ex.: sistema Magic Seat da Honda). Nas versões modernas, rebate elétrico por botão no porta-malas.

**Imagem:** [I36-banco-traseiro-rebativel.jpg](img/I36-banco-traseiro-rebativel.jpg) — Banco traseiro rebatido — piso plano de carga. (Foto: 1cars.org — busca de imagens, 2026-12-05; página-fonte: https://1cars.org/841-suzuki-baleno-specifications-equipment-photos-videos-reviews.html)

- Viabilidade: Média · Complexidade: Média · Prioridade: P2
- Reutiliza: painéis móveis com pose (o encosto rebatido é uma pose, como as dos faróis) · seating.rearStyle (proposto)
- Parâmetros propostos: seating.rearStyle=bench + pose rebatida 60/40 · seating.rowCount
- Nota: O rebatimento é uma pose sobre a fileira traseira — o sistema de clipes de pose já existe para luzes e painéis. Bloqueio real: a fileira traseira parametrizada ainda não existe.

### 4.1 — Console central alto

- **Tipo:** Console — alto, com seletor · **Região/estilo:** Global · **Época:** 2000 em diante
- **Exemplo real:** Jeep Grand Cherokee Summit 2024 (foto) — console em preto brilhante com seletor giratório, botões AUTO/SPORT e display PRND

Estrutura alta entre os bancos dianteiros que vai do painel até o apoio de braço: abriga a alavanca/seletor de câmbio, porta-copos, porta-objetos com tampa, carregador de celular e botões de modos de condução. Acabamento em piano black, couro com costura, alumínio ou madeira; cria uma “cabine” separando motorista e passageiro.

**Imagem:** [I41-console-central-alto.jpg](img/I41-console-central-alto.jpg) — Jeep Grand Cherokee Summit 2024 — console alto com seletor giratório. (Foto: MotorTrend / Hot Rod)

- Viabilidade: Baixa · Complexidade: Média · Prioridade: P2
- Reutiliza: — (não há console.* no schema; ausência verificada por busca no inventário da auditoria)
- Parâmetros propostos: interior.consoleStyle=high · interior.shifterStyle (lever/rotary/buttons) · interior.armrest
- Nota: Subsistema novo do zero: não há geometria de console para parametrizar. Entra na 2ª fatia do cockpit, depois de H-point e bancos.

### 4.2 — Túnel baixo (console baixo)

- **Tipo:** Console — túnel de transmissão · **Região/estilo:** Europeu / clássicos · **Época:** 1950–2000
- **Exemplo real:** Citroën Xantia 1997 (foto) — câmbio manual de 5 marchas sobre o túnel baixo, sem console alto

Túnel de transmissão baixo entre os bancos, sem estrutura alta: apenas a alavanca de câmbio com coifa, o freio de mão e, no máximo, um pequeno porta-objetos. O assoalho entre os bancos fica quase livre — típico de carros com câmbio manual e tração traseira, ou de populares com pouco equipamento. Visual limpo e espartano. (A mesma foto ilustra as entradas I13 e I61, com focos diferentes.)

**Imagem:** [I42-tunel-baixo-console-baixo.jpg](img/I42-tunel-baixo-console-baixo.jpg) — Citroën Xantia — túnel baixo e câmbio manual de 5 marchas. (Foto: André Citroën Club — busca de imagens, 2026-12-05; página-fonte: https://www.andre-citroen-club.de/forums/topic/172611-xantia-rarit%C3%A4ten-angebote/?&page=94)

- Viabilidade: Baixa · Complexidade: Média · Prioridade: P2
- Reutiliza: — (sem console parametrizado)
- Parâmetros propostos: interior.consoleStyle=low/none · interior.transmissionTunnel (default por drivetrainLayout: FF sem túnel alto; FR/FMR com túnel)
- Nota: O túnel é consequência do layout de tração — que também não existe como parâmetro. Os dois entram juntos no pacote P2 de arquitetura.

### 4.3 — Alavanca de câmbio no painel

- **Tipo:** Controle — dashboard shifter · **Região/estilo:** Europeu (populares) · **Época:** 1950–1980
- **Exemplo real:** Citroën 2CV e Renault 4 — os exemplos clássicos (foto: painel de 2CV com a alavanca “guarda-chuva”); ano/modelo específico não verificado em fonte nesta rodada

Alavanca de câmbio que sai do próprio painel (e não do assoalho nem da coluna de direção), com haste longa e manopla ao alcance da mão, operada em padrão H. Libera totalmente o assoalho e permite o banco inteiriço; comum em populares europeus e em carros com tração dianteira e motor transversal. Mecanismo por cabos ou hastes até a caixa de câmbio.

**Imagem:** [I43-alavanca-de-cambio-no-painel.jpg](img/I43-alavanca-de-cambio-no-painel.jpg) — Citroën 2CV — a alavanca de câmbio que sai do painel. (Foto: Trade Classics — busca de imagens, 2026-12-05; página-fonte: https://www.tradeclassics.com/auctions/citroen/1990-citroen-2cv-dolly-2/)

- Viabilidade: Baixa · Complexidade: Baixa · Prioridade: P2
- Reutiliza: interior.shifterStyle (proposto) — a posição “painel” é uma variante da mesma enumeração
- Parâmetros propostos: interior.shifterStyle += dashboard · depende de interior.consoleStyle=none + seating.frontStyle=bench
- Nota: Como geometria é trivial (uma haste no painel); como sistema, depende do cockpit existir. É o tipo de detalhe que dá identidade aos populares europeus no sorteio por era/região.

### 5.1 — Cluster analógico

- **Tipo:** Instrumentos — mostradores de ponteiro · **Região/estilo:** Global · **Época:** 1900–2020
- **Exemplo real:** Mazda Miata/MX-5 (foto, mostradores RevLimiter “Golden Era”); cluster do Citroën GS 1974 (entrada I12)

Painel de instrumentos atrás do volante com mostradores redondos de ponteiro: velocímetro grande (km/h ou mph), tacômetro (rpm, com zona vermelha), combustível, temperatura e pressão de óleo; hodômetro mecânico ou digital pequeno no centro. Fundos pretos ou brancos, números brancos e agulhas laranja/vermelhas; iluminação por lâmpadas. É o instrumento que define a identidade visual do painel em quase todas as eras.

**Imagem:** [I51-cluster-analogico.jpg](img/I51-cluster-analogico.jpg) — Cluster analógico (mostradores para Mazda Miata) — foto de produto. (Foto: RevLimiter — foto de produto)

- Viabilidade: Baixa · Complexidade: Média · Prioridade: P1
- Reutiliza: — (sem cluster parametrizado)
- Parâmetros propostos: interior.clusterType=analog-dials · mostradores como sub-geometria do dashboardStyle
- Nota: Peça central do cockpit v1: o cluster analógico é um conjunto de cilindros + ponteiros sobre o painel — geometria simples, alto valor de identidade por era.

### 5.2 — Cluster digital

- **Tipo:** Instrumentos — tela atrás do volante · **Região/estilo:** Global (premium) · **Época:** 2015 em diante
- **Exemplo real:** Cluster digital moderno em tela curva (foto) — 0 km/h, modo NORMAL, avisos; Haval H6 2021 (foto alternativa da pesquisa)

Tela digital (geralmente 10–12,3 pol.) no lugar dos mostradores físicos, atrás do volante: velocímetro numérico grande, tacômetro gráfico, combustível/bateria, marcha engatada, avisos e navegação — tudo reconfigurável por modo de condução (Normal/Sport/Eco) e tema de cores. Pode se unir à tela central numa única peça curva de vidro.

**Características/dimensões:** Sem fonte para tamanhos típicos — a faixa 10–12,3 pol. é descrição de época da pesquisa, não medida verificada

**Imagem:** [I52-cluster-digital.jpg](img/I52-cluster-digital.jpg) — Cluster digital — tela curva atrás do volante. (Foto: Tru Vue)

- Viabilidade: Baixa · Complexidade: Baixa · Prioridade: P1
- Reutiliza: — (sem cluster parametrizado)
- Parâmetros propostos: interior.clusterType=digital-screen · interior.screenSizeInches compartilhado com a tela central
- Nota: É a variante mais barata de cluster: um painel de vidro com textura emissiva. Entra no cockpit v1 junto com o analógico.

### 5.3 — HUD (head-up display)

- **Tipo:** Instrumentos — projeção no para-brisa · **Região/estilo:** Americano / global · **Época:** 1988 em diante
- **Exemplo real:** Fato verificado: 1º HUD de produção — Oldsmobile Cutlass Supreme Indy 500 Pace Car, maio de 1988 (50 unidades), com VFD e ótica reflexiva. Foto: HUD moderno projetando velocidade e navegação no para-brisa

Projetor embutido no painel que reflete informações no para-brisa (ou numa lâmina transparente sobre o painel), formando uma imagem virtual que parece flutuar à frente do carro, na linha de visão do motorista. Os primeiros mostravam só velocidade digital e setas; os modernos mostram navegação com setas de realidade aumentada, velocidade, alertas de colisão e limites de velocidade, em cores. Origem militar (aviação). No pioneiro de 1988, a imagem virtual ficava aproximadamente à distância do para-choque dianteiro, logo acima da linha do capô (SAE 890288).

**Características/dimensões:** Imagem virtual a ~distância do para-choque dianteiro (fonte SAE 890288); sem valores em metros verificados

**Imagem:** [I53-hud-head-up-display.jpg](img/I53-hud-head-up-display.jpg) — HUD projetando a velocidade no para-brisa (unidade sobre o painel). (Foto: TunedApe — busca de imagens, 2026-12-05; página-fonte: https://tunedape.com/shop/driveview-hud-speedometer-car-display/)

- Viabilidade: Baixa · Complexidade: Média · Prioridade: P2
- Reutiliza: glazing.* (o para-brisa existe como superfície) — nenhum emissor de HUD
- Parâmetros propostos: interior.clusterType=hud como complemento · plano emissivo sobre o para-brisa (textura, não geometria)
- Nota: Como efeito visual é uma textura emissiva no vidro — barato; como sistema, é o terceiro tipo de cluster. P2, depois de analógico e digital.
- Fontes de texto: https://www.sae.org/papers/first-head-display-introduced-general-motors-890288 · https://en.wikipedia.org/wiki/Automotive_head-up_display

### 6.1 — Câmbio manual no assoalho

- **Tipo:** Controle — alavanca em H · **Região/estilo:** Global · **Época:** 1900 em diante
- **Exemplo real:** Citroën Xantia 1997 (foto) — manual de 5 marchas com coifa de couro e diagrama no topo da manopla

Alavanca de câmbio com manopla (esférica ou em T) que sai do túnel central, com coifa de couro ou borracha e o diagrama do padrão H na manopla (1–5 ou 1–6 marchas + ré). Exige pedal de embreagem; a alavanca se move em padrão H com engates mecânicos por trambulador. É o controle de câmbio mais longevo da história do automóvel. (A mesma foto ilustra I13/I42, com focos diferentes.)

**Imagem:** [I61-cambio-manual-no-assoalho.jpg](img/I61-cambio-manual-no-assoalho.jpg) — Câmbio manual no assoalho — a alavanca do Xantia em primeiro plano (mesma foto de I42, outro foco). (Foto: André Citroën Club — busca de imagens, 2026-12-05; página-fonte: https://www.andre-citroen-club.de/forums/topic/172611-xantia-rarit%C3%A4ten-angebote/?&page=94)

- Viabilidade: Baixa · Complexidade: Baixa · Prioridade: P2
- Reutiliza: — (sem shifter parametrizado)
- Parâmetros propostos: interior.shifterStyle=lever · coifa + manopla como primitiva do console
- Nota: Uma haste + esfera + coifa: a primitiva mais simples do cockpit. Entra com o console (P2), sem custo próprio relevante.

### 6.2 — Câmbio na coluna (column shifter)

- **Tipo:** Controle — haste na coluna de direção · **Região/estilo:** Americano · **Época:** 1930–1990 (+ retorno em EVs)
- **Exemplo real:** Clássicos americanos com alavanca cromada na coluna (foto); Hyundai Kona 2026 — seletor eletrônico na coluna com P-R-N-D iluminados

Alavanca de câmbio montada na coluna de direção, à direita do volante, operada sem tirar a mão do volante. Nos automáticos clássicos, o padrão é P-R-N-D-L com indicador no painel; nos manuais antigos de 3 marchas (“three on the tree”), o padrão H era feito na coluna. Libera o assoalho e permite o banco inteiriço. Voltou em EVs e picapes modernas como haste eletrônica compacta.

**Imagem:** [I62-cambio-na-coluna-column-shifter.jpg](img/I62-cambio-na-coluna-column-shifter.jpg) — Alavanca de câmbio na coluna de direção — clássico americano. (Foto: Get CyberTrucked)

- Viabilidade: Baixa · Complexidade: Baixa · Prioridade: P2
- Reutiliza: combina com seating.frontStyle=bench (já existente)
- Parâmetros propostos: interior.shifterStyle=column · depende de interior.steeringWheel* (a haste mora na coluna)
- Nota: Variante de posição do mesmo shifterStyle. O retorno moderno (haste eletrônica) faz a mesma escolha servir a duas eras — bom custo-benefício dentro do pacote.

### 6.3 — Automático por botão / dial + freio eletrônico

- **Tipo:** Controle — seletor eletrônico · **Região/estilo:** Global · **Época:** 2010 em diante
- **Exemplo real:** MG4 EV (foto) — dial giratório metálico com “P” iluminado; Jeep Grand Cherokee 2024 — dial com display PRND. O dial giratório foi popularizado pelo Jaguar XF 2008 (fato amplamente documentado, sem fonte dedicada consultada nesta rodada)

Seletor de marchas sem alavanca: um botão giratório (dial) metálico com ranhuras no console, ou fileira de botões P-R-N-D no painel/console; ao desligar, muitos retornam sozinhos para P. Acompanha o freio de estacionamento eletrônico: um pequeno botão com “P” que aciona o freio traseiro por motor elétrico, com função auto-hold; substitui a alavanca de freio de mão entre os bancos e libera espaço no console. Sem cabo de aço — tudo por sinal eletrônico. O freio eletrônico difundiu-se a partir de ~2005.

**Imagem:** [I63-automatico-por-botao-dial-freio-eletronico.jpg](img/I63-automatico-por-botao-dial-freio-eletronico.jpg) — MG4 EV — o dial giratório do seletor de marchas. (Foto: Mobiwisy)

- Viabilidade: Baixa · Complexidade: Baixa · Prioridade: P2
- Reutiliza: — (sem shifter/console parametrizados)
- Parâmetros propostos: interior.shifterStyle=rotary/buttons · freio eletrônico como detalhe do consoleStyle=high
- Nota: Dial e botões são primitivas mínimas (cilindro ranhurado / caixas). O par dial + freio eletrônico é a assinatura do console moderno — entra junto com I41.

### 6.4 — Freio de mão por alavanca

- **Tipo:** Controle — freio de estacionamento mecânico · **Região/estilo:** Global · **Época:** 1900–2020
- **Exemplo real:** Praticamente todos os carros com câmbio manual até os anos 2010 (ex.: o Citroën Xantia das fotos deste catálogo). Foto: alavanca de freio de mão entre os bancos

Alavanca vertical entre os bancos (ou sob o painel, em alguns clássicos) com botão de destrave no topo e catraca audível; puxa cabos de aço até os freios traseiros. Permite o “cavalo de pau” e o controle manual em ladeiras; ocupa espaço no console e exige força no braço. Foi sendo substituído pelo freio eletrônico (entrada I63) nos anos 2010–2020. Sem fonte textual dedicada consultada nesta rodada — a verificar.

**Imagem:** [I64-freio-de-mao-por-alavanca.jpg](img/I64-freio-de-mao-por-alavanca.jpg) — Alavanca de freio de mão — foto de produto. (Foto: Info-Auto — busca de imagens, 2026-12-05; página-fonte: https://www.info-auto.org/boutique/freinage/freinage-frein-a-main-et-tambours/levier-de-frein-a-main/?add-to-cart=4354)

- Viabilidade: Baixa · Complexidade: Baixa · Prioridade: P2
- Reutiliza: — (sem console parametrizado)
- Parâmetros propostos: detalhe do interior.consoleStyle=low · some quando shifterStyle é eletrônico (regra de validação semântica)
- Nota: Outra primitiva mínima do túnel. O par alavanca × botão eletrônico é uma regra de época que o validador semântico pode cobrar (como já cobra 8 erros de carroceria).

### 7.1 — Materiais macios: couro, tecido e vinil

- **Tipo:** Material — revestimentos macios · **Região/estilo:** Global · **Época:** Todas
- **Exemplo real:** Mercedes-Benz Classe S (foto) — couro bege costurado; vinil dominante nos anos 60–80; Alcantara em esportivos

Couro — revestimento premium de bancos, volante, portas e painel; liso, perfurado (ventilação), com costura contrastante ou acabamento Nappa; envelhece com pátina e exige hidratação. Tecido — malha, veludo ou Alcantara (camurça sintética) em bancos e teto; respirável e barato, comum em populares e esportivos (Alcantara em volantes e bancos de pista). Vinil — imitação de couro em PVC, dominante nos anos 60–80 (bancos inteiriços, painéis e portas); resistente à água e barato, mas esquenta ao sol e racha com o tempo.

**Características/dimensões:** Roughness PBR verificado (PHASE2): couro preto full-grain 0,64 (faixa medida 0,61–0,67) · vinil 0,40–0,60 (faixa de projeto) · tecido/Alcantara 0,60–0,90 + sheen 0,2–0,5

**Imagem:** [I71-materiais-macios-couro-tecido-e-vinil.jpg](img/I71-materiais-macios-couro-tecido-e-vinil.jpg) — Mercedes-Benz Classe S — couro bege costurado. (Foto: Autoblog)

- Viabilidade: Alta · Complexidade: Baixa · Prioridade: P1
- Reutiliza: seating.upholstery=fabric/leather/vinyl — as 3 escolhas já existem · seating.color
- Parâmetros propostos: base.leatherRoughness (0,64) e roughness por material de interior · sheen para tecido/Alcantara
- Nota: A escolha discreta já existe; o que falta é o valor PBR por material — o couro tem média medida (0,64) pronta para virar default documentado.

### 7.2 — Materiais rígidos e decorativos

- **Tipo:** Material — madeira, alumínio, carbono, plástico · **Região/estilo:** Global · **Época:** Todas
- **Exemplo real:** Mercedes-Benz Classe S (foto) — madeira escura e controles metálicos; paddle shifters de carbono no volante esportivo (I22)

Madeira — lâminas de nogueira, carvalho ou eucalipto com verniz brilhante (clássico) ou poro aberto fosco (moderno), no painel, console e portas de carros de luxo. Alumínio — escovado ou anodizado em frisos, pedais, botões e acabamentos; leve, frio ao toque, visual técnico. Fibra de carbono — trama visível em verniz, em painéis, volantes e consoles de esportivos; leve e rígida, sinal de performance. Plástico texturizado — ABS com grão de couro ou geométrico, base de quase todos os painéis desde os anos 70; pode ter acabamento soft-touch. Sem imagem dedicada de fibra de carbono em interior nesta rodada (o volante I22 mostra paddles de carbono em foto de produto).

**Características/dimensões:** Roughness PBR verificado (PHASE2): alumínio escovado 0,20–0,40 + anisotropia 0,5–1,0 · plástico preto texturizado 0,70–0,90

**Imagem:** [I72-materiais-rigidos-e-decorativos.jpg](img/I72-materiais-rigidos-e-decorativos.jpg) — Mercedes-Benz Classe S — madeira escura e controles metálicos. (Foto: ZigWheels)

- Viabilidade: Alta · Complexidade: Média · Prioridade: P1
- Reutiliza: base.paintFinish (7 acabamentos — para a pintura) · interior.dashboardMaterial (proposto) consumiria estes valores
- Parâmetros propostos: interior.dashboardMaterial=plastic-textured/leather/wood/carbon/aluminum · anisotropia do alumínio no bake PBR
- Nota: Os valores PBR estão verificados e o bake já suporta clearcoat/iridescência; falta o parâmetro de material do painel para consumi-los. Madeira e carbono pedem textura procedural nova (trama/veio) — daí a complexidade média.

### 8.1 — Teto interno, porta-luvas e porta-copos

- **Tipo:** Acabamento — headliner e porta-objetos · **Região/estilo:** Global · **Época:** Todas
- **Exemplo real:** Jaguar Mark V 1950 (foto) — porta-luvas com tampa e fecho cromado no painel metálico; Tesla Model 3 — porta-copos no console (I15)

Teto interno (headliner) — forro do teto em tecido, vinil ou Alcantara, moldado seguindo o teto; pode trazer luzes de leitura, alças de apoio, console de teto com porta-óculos e, em premium, céu estrelado em fibra ótica (Rolls-Royce). Porta-luvas — compartimento com tampa no painel do passageiro, com fecho cromado nos clássicos e trava com chave; nos primeiros carros com airbag de passageiro, o airbag ocupou esse espaço. Porta-copos — suportes redondos no console ou nas portas; inexistentes nos clássicos (surgem nos EUA nos anos 80–90 e viram padrão nos 2000), nos modernos com refrigeração/aquecimento. Sem imagem dedicada de headliner ou de porta-copos em close nesta rodada; a história do porta-copos está a verificar.

**Imagem:** [I81-teto-interno-porta-luvas-e-porta-copos.jpg](img/I81-teto-interno-porta-luvas-e-porta-copos.jpg) — Jaguar Mark V 1950 — porta-luvas com fecho cromado no painel metálico. (Foto: Hypercars.io / Mecum)

- Viabilidade: Baixa · Complexidade: Baixa · Prioridade: P2
- Reutiliza: car.sunroof/roofType (o teto externo existe; o forro interno, não)
- Parâmetros propostos: detalhes do cockpit v1 (porta-luvas como painel com pivô — o sistema de painéis móveis já existe para portas/capô)
- Nota: São detalhes de acabamento do cockpit: baratos individualmente, mas só depois que painel e console existirem como superfícies parametrizadas.

### 8.2 — Telas traseiras (entretenimento)

- **Tipo:** Outros — entretenimento traseiro · **Região/estilo:** Global (SUVs/limusines) · **Época:** 2000 em diante
- **Exemplo real:** Cadillac Escalade Platinum 2015 — duas telas nos encostos + flip-down no teto + fones sem fio; foto: telas traseiras com apps (produto)

Telas para os passageiros traseiros: primeiro telas flip-down no teto (era do DVD), depois telas embutidas no verso dos encostos dianteiros (7–12 pol.) com fones sem fio, entradas HDMI/USB e apps de streaming; em limusines e SUVs de luxo, há ainda telas no console traseiro e clima próprio. Permitem filmes, jogos e navegação independentes da tela dianteira. Sem fonte para tamanhos típicos — a faixa 7–12 pol. é descrição de época da pesquisa.

**Imagem:** [I82-telas-traseiras-entretenimento.jpg](img/I82-telas-traseiras-entretenimento.jpg) — Telas traseiras nos encostos, com apps — foto de produto. (Foto: Rovaira — foto de produto)

- Viabilidade: Baixa · Complexidade: Baixa · Prioridade: P2
- Reutiliza: seating.rearStyle (proposto) — as telas moram nos encostos
- Parâmetros propostos: detalhe de seating (telas nos encostos) + interior.screenSizeInches traseiro
- Nota: Dependência dupla: fileira traseira parametrizada + telas como detalhe. Cosmético puro — P2.

### 8.3 — Botões no volante (multifunção)

- **Tipo:** Outros — controles no volante · **Região/estilo:** Global · **Época:** 1990 em diante
- **Exemplo real:** Volante BMW esportivo (I22) — botões nos raios e paddles; Tesla yoke (foto, I24) — setas e limpador viraram botões de toque, sem hastes

Botões nos raios do volante para controlar sem tirar as mãos do aro: volume e troca de faixa, atender/desligar telefone, comando de voz, piloto automático com ajuste de velocidade e distância, e troca de telas do cluster. Nos volantes modernos, os botões são de toque capacitivo com resposta háptica; no yoke da Tesla, eles substituem até as setas e o limpador. O centro do volante mantém a buzina e o airbag. (A foto é a mesma da entrada I24; uma foto de volante multifunção convencional diferenciaria melhor — pendência registrada.)

**Características/dimensões:** Não aplicável

**Imagem:** [I83-botoes-no-volante-multifuncao.jpg](img/I83-botoes-no-volante-multifuncao.jpg) — Botões de toque no yoke da Tesla — setas e limpador sem hastes (mesma foto de I24, outro foco). (Foto: MotorBiscuit; página-fonte: http://www.bmwfaq.com/threads/tesla-recorre-620-km-completamente-solo-ultima-actualizacion-del-fsd-haters-del-electrico-welcome-back.1072027/latest)

- Viabilidade: Média · Complexidade: Baixa · Prioridade: P1
- Reutiliza: — (sem parâmetros de volante)
- Parâmetros propostos: detalhe de interior.steeringWheelStyle (botões por era: físicos 1990–2010, capacitivos 2020+)
- Nota: São caixinhas sobre os raios — detalhe barato que data o interior com precisão. Entra como sub-opção dos estilos de volante no cockpit v1.
- Fontes de texto: https://electrek.co/2021/01/27/tesla-new-steering-wheel-force-touch-buttons-autopilot-sensors/

---

## Apêndice — método, gaps, fontes e limitações (texto corrido da página)

Seção 04 · Método
## Como ler a análise de implementação
 Cada entrada recebe um trio — Viabilidade, Complexidade, Prioridade — atribuído por critérios fixos (verificação técnica do repo, 2026-12-05), não por impressão. EXISTENTE é fato lido no código (arquivo/linha na auditoria). PROPOSTO é sugestão de design desta pesquisa: não existe no repo, e a faixa vem de fonte externa citada ou está marcada “sem fonte — faixa a calibrar”. Regra de desempate: se um item satisfaz dois níveis de viabilidade, vale o mais baixo (mais conservador).
### Viabilidade — o quanto o motor atual já suporta
| Nível | Definição operacional | Evidência típica | 
| Alta | Encaixa num gerador/módulo existente sem nova topologia; default = comportamento atual (nenhum preset muda); dados de referência disponíveis; sem bump de versão, ou só bump simples | Parâmetro escalar novo com default 0; extensão de enum; literal que vira tabela de dados | 
| Média | Exige extensão de um gerador existente (novo arquivo, reescrita parcial, novo socket), ou dado de referência a calibrar, ou bump de CAR_GENERATOR_VERSION 2→3 + migração de receita (que hoje não existe) | lights v3 (sockets + fáscia); wheel-set v3 (ET + stagger); perfil por spline | 
| Baixa | Exige nova topologia/arquitetura (spline de perfil, solver, novo sistema), ou dado de referência inexistente publicado, ou dependência externa pesada | Estimador de Cd; frameType com efeito real; tipos de porta com novo pivô | 
### Complexidade procedural — o quanto de geometria/lógica muda
| Nível | Definição | Exemplos | 
| Baixa | Um escalar, bool ou enum novo que só altera um número já consumido; nenhuma geometria nova | car.beltRiseMm ; rimStyle: eight-spoke ; boltCount por classe | 
| Média | Altera geometria de um módulo existente (novo socket, novo contorno 2D, nova tabela por era/tipo) ou acopla dois subsistemas | Gramática de farol; ET + stagger; H-point + warnings de headroom/legroom | 
| Alta | Nova primitiva ou pipeline; acoplamento entre 3+ subsistemas; resultado estatístico com incerteza | Perfil lateral por spline; estimador de Cd; frameType / drivetrainLayout com efeito em assoalho/vão/frunk | 
### Prioridade — a mesma escala da auditoria do repo
| Nível | Definição | Exemplos | 
| P0 | Desbloqueia realismo geral ou corrige erro de documentação/arquétipo; maior retorno por esforço; pré-requisito de outros itens | Validador de proporções; perfil por spline; 6 deltas DrivAerNet++ (default 0); corrigir README 68→72 / 14→19 | 
| P1 | Gramática de um subsistema inteiro; melhora visível de uma classe de veículo | Gramática de farol (lights v3); gramática de aro (wheel-set v3); H-point (seating v2, 1ª fatia); Cd v1 | 
| P2 | Roadmap de famílias, polimento, dependências externas ou itens que dependem de P0/P1 | frameType + drivetrainLayout ; novas carrocerias (minivan, roadster, kei); doorType ; PS1 completo | 
 Regras transversais (verificadas na auditoria)
 1) Toda mudança de geometria exige bump de CAR_GENERATOR_VERSION — e a migração de receitas não existe (ROADMAP F0 pendente): receitas antigas falham com erro, não warning. Resolver isso é pré-requisito de qualquer P0/P1 que mude geometria. 2) Pela ADR-01, a família só estreita módulos: range maior exige versão nova do módulo, não override. 3) Parâmetro novo precisa de subSeedComponent próprio — senão o sorteio existente muda e o determinismo quebra. 4) Não inventar Cd: o estimador proposto declara incerteza de ±0,02–0,03 e nunca exibe 3 casas decimais como “verdade”.
### Os 72 parâmetros hoje, por grupo
| Grupo | Qtd. | O que cobre (resumo) | 
| car.* | 33 | bodyStyle (5), era (4), portas, teto, dimensões contínuas, beltline, rake, traseira, nariz, grade, para-choque, capô, spoiler, teto solar, retrovisores, maçanetas, placas | 
| base.* | 12 | Escala, paleta/cores, acabamento de pintura (7), envelopamento, desgaste/sujeira/ferrugem, pivô, eixo | 
| wheels.* | 12 | 9 estilos de aro, raios, aro 12–20 pol, pneu ISO (largura/aspecto), banda de rodagem, acabamento/cor, parafusos, concavidade, pinça, faixa branca | 
| lights.* | 6 | Forma do farol (6), forma da lanterna (4), DRL (3), moldura, neblina, intensidade emissiva — tamanho/posição 100% derivados | 
| glazing.* | 3 | Cor e opacidade do vidro, estilo da moldura | 
| powertrain.* | 3 | Tipo (combustão/híbrido/elétrico), layout do escape (5), diâmetro da ponteira | 
| seating.* | 3 | Estilo do banco dianteiro (bucket/sport/bench), revestimento, cor — sem H-point, sem fileira traseira | 
 Contagem por script sobre o schema do repo (HEAD bd1a4459 ). O README do projeto (68 parâmetros / 14 presets) e a ficha (18 presets) estão desatualizados — os valores deste catálogo são 72 / 19 .
 Seção 05 · Gaps críticos
## Os 3 gaps que o catálogo mais expõe
 A pesquisa inteira converge para três ausências verificadas no código. Elas aparecem repetidas nas análises das entradas — aqui está o resumo executivo, com o caminho de implementação de cada uma.
#### 1 · Offset ET de roda — ausente
 A face do aro vem de rimDepth e a bitola é derivada da largura do pneu: ET está embutido e invisível. Impossível fazer roda flush/stanced, stretch (aro largo + pneu estreito) ou bitola traseira maior. Caminho: wheels.offsetEtMm (−20…+45 mm, defaults por classe — PHASE2, verificado) + wheels.rearTireWidthMm · P1, viabilidade Média, ~1 semana.
#### 2 · H-point — ausente
 O banco nasce em yFloor + 0,11 e flutua com o vão livre: num sedã, fica ~0,26 m abaixo do H-point real. Nenhuma regra valida headroom/legroom; teto e banco não conversam. Caminho: seating.hPointHeightMm derivado da classe (tabela Car and Driver, 461 veículos — verificado) + warnings · P1, viabilidade Média, ~1 semana.
#### 3 · Farol slim / light bar — incompatível
 headlampShape: slim-led existe como contorno, mas o socket fixa altura de 75–155 mm e largura ≤ 0,40 m. O slim real tem altura óptica de até ~10 mm; a light bar tem largura ≈ a frente toda e 15–30 mm de altura. Caminho: lights.headlampHeightMm (mín. 10 mm) + headlampWidthFrac + lightBarFront + DRL light-bar · P1, viabilidade Média, 1–2 semanas.
### Ranges do schema × carros reais
 Limites verificados do schema atual que excluem veículos deste catálogo — a página não promete o que o gerador não cobre:
| Dimensão | Máx./mín. do schema | Quem fica de fora | 
| Comprimento | 3,30–5,20 m | ZIL-41047 (6,34 m), picape grande (até 6,10 m); pelo mínimo: Isetta (2,36 m), N360 (3,00 m), BR-800/Supermini (3,20 m) | 
| Largura | 1,50–1,92 m | ZIL (2,09 m), Impala 1959 (2,03 m), Charger R/T (1,95 m); pelo mínimo: N360 (1,30 m), Isetta (1,38 m) | 
| Altura | 1,32–1,85 m | UAZ-469 (2,05 m), SUV grande/picape (até 1,95 m); pelo mínimo: Puma GTE (1,16 m), Miura Sport (1,17 m), MX-5 NA (1,23 m) | 
| Entre-eixos | 2,20–3,20 m | ZIL (3,88 m), picape grande (3,30–3,70 m); pelo mínimo: Isetta (1,50 m), BR-800 (1,90 m), Supermini (2,00 m), X-12 (2,04 m), Puma (2,15 m) | 
| Vão livre | 0,10–0,27 m | Hilux real: 0,293 m; Carajás: 0,28 m — ambos acima do teto atual | 
 Correções de convenção (para não repetir os erros do dossiê original)
 Pilar A: 25–35° é a partir da horizontal (= 55–65° da vertical); o código ( windshieldRakeDegrees 40–68° da vertical, default 56°) está certo. WB/L: a banda “boa” de 58–63% é sedan-cêntrica — usar bandas por segmento (sedã/GT 57–62%, hatch 60–67% com correção de sorteio para 0,58–0,67, SUV 58–63%, picape 56–62%, esportivo 54–60%). H/Ø do pneu: crossover real é 2,2–2,5× (Model Y: 2,28×), não 2,6–3,0×.
 Seção 06 · Fontes
## Fontes e selos de verificação
 Cada entrada traz suas fontes de texto e o crédito da foto. Abaixo, as fontes estruturais da pesquisa e o significado dos selos usados no site.
 verificado lido diretamente na fonte primária (código do repo, ficha oficial do fabricante, norma/artigo) ·
 índice base de especificações ou referência secundária confiável ·
 a verificar registrado na pesquisa como pendente — não usar como fato.
 - O próprio código — github.com/raillen/vehiclecraft , HEAD bd1a4459 lido arquivo a arquivo (schema, layout, archetypes, presets, generators, ADRs) + auditorias AUDIT.md e PHASE2.md do projeto verificado — leitura direta 
 - Fichas oficiais de fabricantes: Audi MediaCenter (A7) · Toyota UK (Hilux) · Toyota Global (Prius) · Volvo Cars Heritage (1800ES) · Mercedes-Benz USA (MBUX Hyperscreen) verificado 
 - Normas e artigos técnicos: SAE 890288 (1º HUD) · ECE R48 / FMVSS 108 via PHASE2 (altura legal de farol) · tabela de parâmetros DrivAerNet++ (arXiv 2406.09624) — deltas de ±mm/±° com default 0 verificado 
 - Bases de especificações usadas nas dimensões: Carfolio · Auto-Data · Auto-DB · Cars-Directory · Autogram · UltimateSpecs índice 
 - Referências históricas por modelo: Wikipedia (Car body style) e páginas de modelo (W111, Golf Mk1/Mk7, Cherokee XJ, Qashqai, Evoque, VAZ-2101, GAZ-24, UAZ-469, ZIL-41047, MX-5 NA, 1800ES, Brasília) · Wikipedia pt (Gurgel BR-800, Supermini, Carajás, Puma GTE) índice 
 - Fontes brasileiras de nicho: Manual de Serviços Gurgel (gurgel800.com.br) · Conexão Automotiva e O Mecânico (Miura) · Portal São Francisco (X-12, Carajás) índice 
 - Imagens: busca de imagens de 2026-12-05 (skill image-search) + URLs retornadas pelas frentes de pesquisa; todas as fotos foram baixadas para este site e conferidas visualmente antes de publicar; crédito e página-fonte sob cada foto e no arquivo .md verificado — conferência visual 2026-12-05 
 - Pendentes herdados da pesquisa: largura do Miura Sport sem fonte · história do freio eletrônico e do dial do Jaguar XF 2008 a verificar · fonte textual do apoio lombar (I34) a verificar · página-fonte do anúncio do Cherokee XJ (C08) a confirmar 
 Seção 07 · Limitações
## Limitações desta pesquisa
 - Dimensões “sem fonte / proposto” — alturas de LED slim e de farol matriz, lente de projetor, alturas de lip/ducktail/power bulge, medidas de grades (exceto a contagem Jeep), para-choques, retrovisores, portas, tetos e a maioria das medidas de interior não têm fonte pública localizada: são estimativas de trabalho marcadas na entrada e não devem ser fixadas no VehicleCraft sem medir em foto com escala ou achar ficha técnica.
 - Miura Sport (C30): largura sem fonte encontrada — o campo ficou vazio de propósito; comprimento/altura/entre-eixos vêm de fontes BR secundárias.
 - Interiores: várias descrições foram baseadas nas imagens obtidas (a pesquisa registra “sem fonte textual dedicada consultada nesta rodada”); dimensões de volantes, bancos e telas típicas não foram publicadas por falta de fonte. Fatos com fonte textual verificada estão destacados nas entradas (airbag W126 1981, HUD 1988, yoke 2021, Hyperscreen).
 - Fotos com ressalva (todas registradas na legenda ou na entrada): C07 mostra um Volvo 240 Torslanda 1993 pela Série 200; C31 é uma Brasília 1977 (a entrada descreve o lançamento de 1973); I14 mostra central multimídia de reposição num Teana; I32 é um bench moderno de estofaria, não um clássico; I34 é ilustrativa (o mecanismo lombar é interno); I53 mostra uma unidade de HUD sobre o painel; F5, P2, P3, A1, A2, I22, I31, I51, I64 e I82 são fotos de produto; T2/W2 e I24/I83 compartilham a mesma foto entre entradas; I42/I61 usam a mesma foto do Xantia com focos diferentes.
 - Divergências de ficha técnica entre fontes são comuns em clássicos (comprimento do Golf Mk1, largura do Prius, altura do Lada etc.) — a entrada registra a divergência e indica o valor adotado e por quê.
 - Verificação do VehicleCraft: a auditoria foi somente-leitura por design — npm test / npm run build não foram rodados e nenhuma captura WebGL foi gerada; afirmações sobre aparência são inferências do código + tabelas de referência. Os selos EXISTENTE/PROPOSTO refletem o HEAD bd1a4459 de 2026-12-04.
 - Snapshot: esta página é uma fotografia de 2026-12-05. Preços, disponibilidade de peças de aftermarket citadas e o próprio repo mudam; só uma nova pesquisa atualiza o catálogo.
 Catálogo VehicleCraft — Peças, Carrocerias e Interiores · Pesquisa de 2026-12-05 (frentes A–D) · Companion do Dossiê VehicleCraft · Análise de implementação contra o repo em HEAD bd1a4459 · Valores marcados “sem fonte / proposto” são estimativas de trabalho, não dados verificados.
