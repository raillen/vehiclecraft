# VehicleCraft — Dossiê de Pesquisa: Carrocerias, Arquitetura, Design e Modelagem Procedural

**Projeto:** https://github.com/raillen/vehiclecraft
**Data da pesquisa:** 2026-12-04
**Status:** 4 páginas verificadas ao vivo em 2026-12-04 (GitHub do VehicleCraft, Wikipedia *Car body style*, *Perfection in Proportions*, arXiv DrivAerNet++); o restante vem de resultados de busca lidos na mesma data (marcado `índice`). Trate os números de `índice` como faixas a conferir contra a ficha oficial da montadora antes de fixá-los como presets exatos.

## Resumo

**Resposta direta.** A web sustenta uma parametrização completa e utilizável em código dos automóveis — e ela se encaixa quase 1:1 na arquitetura do VehicleCraft. Verificado ao vivo em 2026-12-04, `raillen/vehiclecraft` é o **VehicleCraft Studio v0.2.0** (criado em 2026-12-03, MIT, 22 commits): um estúdio web para veículos 3D procedurais determinísticos e exportáveis, família `ground.car` implementada — **hatch, sedan/coupé, wagon (perua), SUV e pickup, 2/3/4/5 portas; 72 parâmetros, 19 presets, LOD0–2, 3 estilos (PBR realista, Stylized HQ, Retro PS1)**, módulos compartilhados `wheel-set`, `lights`, `glazing`, `powertrain`, `seating`, exportação GLB 2.0 com pivôs/animações e receita JSON reimportável, 27 comandos headless. O README promete ainda um catálogo documentado de 14 famílias (P0–P3).

**O que este dossiê entrega, em ordem de prioridade:**

1. **Uma tabela de parâmetros (§3)** pronta para virar presets/faixas: comprimento/largura/altura/entre-eixos/bitola/balanços/vão livre/Cd/aro + diâmetro total do pneu por tipo, mais cinco regras de proporção que decidem se um carro gerado "parece certo" (entre-eixos/comprimento **por segmento** — tabela completa no Apêndice C: cupê/esportivo 54–60%, sedan 58–61%, SUV 57–61%, hatch 61–65%, kei 70–74%; altura ÷ Ø do pneu 2,1–2,4× em quase todo carro moderno, SUV medido 2,28–2,40×; greenhouse 35–42% da altura em esportivos; coluna A → eixo dianteiro; coluna C sobre o eixo traseiro). *Bandas corrigidas pela auditoria (Apêndice A) e calibradas com 28 âncoras reais na Fase 3 (Apêndice C) — a versão original trazia WB/L 58–63% único e crossover 2,6–3,0×, ambos errados.*
2. **Uma taxonomia (§1)** para as 9 famílias ainda não implementadas — conversível, cupê como família própria, muscle, esportivo, supercar/hipercarro, GT, kei/micro, roadster, van/MPV — mais fastback/liftback/notchback/shooting-brake/kammback como *variantes de linha de teto* das cinco famílias implementadas, não famílias separadas.
3. **Um núcleo de shape grammar já provado para exatamente este problema (§5):** Orsborn et al. (2006/2008) — 23 características de veículo, 61 regras de posicionamento + 9 de modificação, faixas paramétricas por classe, crossover por mistura de regras de classes. É o projeto acadêmico mais próximo do modelo "72 parâmetros + blending" do VehicleCraft. A contrapartida moderna em ML é o DrivAerNet++ (8.000 carros paramétricos, 26 parâmetros geométricos, Cd por CFD para cada forma).
4. **Módulos de faróis/grade/lanternas (§4) como tabelas de consulta era × região** — o módulo `lights` pode ser dirigido por era (sealed-beam → pop-up → projetor → LED → matrix/light-bar) em vez de geometria livre.

**Confiança:** definições, história das plataformas, datas dos faróis e os artigos DrivAerNet++/shape-grammar têm confiança alta (fontes primárias/acadêmicas, várias verificadas ao vivo). As *faixas* de dimensões são médias — compiladas de 3+ fontes que concordam, mas modelos individuais variam muito por segmento e ano; os exemplos por modelo do §3 são as âncoras verificáveis. Páginas de design/press kits de montadoras e alguns canais sociais **não** foram verificados diretamente nesta rodada (ver "Não foi possível verificar").

---

## 1. Tipos de carroceria — taxonomia completa

Definições da Wikipedia, *Car body style* (verificada ao vivo em 2026-12-04, https://en.wikipedia.org/wiki/Car_body_style), cruzadas com https://www.databaseatlas.com/body-styles/ e https://carjini.com/terms/body-styles. Dimensões são as faixas compiladas do §3.2; "origem/ano" é o surgimento amplamente citado, não uma definição legal — vários estilos têm "primeiros" disputados (notados onde as fontes divergem).

| Tipo | Definição / silhueta | Origem / ano | Região típica | Ideia / propósito | Modelos icônicos (ano) |
|---|---|---|---|---|---|
| **Sedan / saloon** | Teto fixo, **3 volumes**: motor / passageiros / carga separados; 2 ou 4 portas | Anos 1910–20, quando carrocerias fechadas substituíram os tourers abertos; forma dominante EUA/Europa nos anos 1930–50 | Global (EUA, Europa, China, Brasil) | Carro de família padrão: silencioso, porta-malas separado, proporções formais | Toyota Camry (2018), Mercedes Classe S, VW Santana/Quantum (Brasil, anos 1980), Chevrolet Opala sedan (1968–92, Brasil) |
| **Hatchback** | 2 volumes; porta traseira articulada no teto, abre para cima; carga compartilha o volume da cabine; 3 ou 5 portas | Exemplos iniciais nos anos 1930; o termo data de 1970 (Merriam-Webster); popularidade de massa na Europa dos anos 1970 | Europa, Japão, Brasil, global | Compacto + versátil; bancos rebatíveis, piso de carga plano | Renault 4 (1961), Renault 16 (1965), VW Golf (1974), Fiat Uno (1984, Giugiaro), VW Gol (1980, best-seller do Brasil por 27 anos) |
| **Cupé / coupe** | 2 portas, até 4 lugares (frequentemente 2+2); teto inclinado, portas sem moldura são comuns | Termo da carruagem *coupé*; cupês motorizados nos anos 1920–30; hardtops sem coluna nos EUA, anos 1940–70 | EUA, Europa, Japão | Carro pessoal esportivo/elegante; estilo acima do espaço traseiro | Ford Mustang (1964½), Chevrolet Camaro (1967), BMW Série 3 Coupé, Toyota Celica (1970) |
| **Conversível / cabriolet** | Teto retrátil/removível: capota de tecido dobrável ou teto rígido retrátil de metal | Tourers abertos 1900–30; conversíveis modernos de capota têxtil dos anos 1950; tetos rígidos retráteis nos anos 2000 | EUA, Europa | Dirigir a céu aberto, teto sob demanda | Mazda MX-5/Miata (1989), VW Beetle Cabriolet, Mercedes SL, Chevrolet Corvette conversível |
| **Roadster** | Carro aberto de 2 lugares, ênfase esportiva; originalmente sem proteção contra o tempo | Termo dos EUA, anos 1900; uso moderno = conversível de 2 lugares | EUA, Reino Unido, Japão, Itália | Esportividade pura, peso mínimo | BMW Z3 (1998), Mazda MX-5, Honda S2000, Jaguar XK120 (1948) |
| **Wagon / estate / station wagon** | 2 volumes, comprimento de sedan, teto estendido até a traseira, tampa quase vertical, coluna D; 5 portas | Wagons como transporte de estações/hotéis, carrocerias de madeira; primeira wagon de aço em massa: 1923 Star Four Model C; primeira toda em aço: 1935 Chevrolet Suburban | EUA, Europa (estate), Austrália | Carga máxima na pegada de um carro; família + bagagem | Volvo 1800ES (1971–73), Buick Roadmaster wagon, VW Parati (Brasil, família Gol), Opel Astra wagon (2004) |
| **SUV** | Carro de passeio + veículo off-road: vão livre alto, ponto H alto, 4WD/AWD, carroceria vertical | Precursores: 1935 Chevrolet Suburban Carryall, 1946 Willys Jeep Station Wagon; SUV de luxo: Jeep Wagoneer (1963); Range Rover (1970) | Origem EUA; global desde os anos 1990 | Ir a qualquer lugar + posição de dirigir dominante, reboque | Jeep Wagoneer (1963–91), Range Rover (1970–96), Toyota Land Cruiser, Ford Explorer (1991), Jeep Cherokee XJ (1984, primeiro Jeep monobloco) |
| **CUV / crossover** | Visual de SUV sobre **plataforma monobloco de carro**; vão livre maior que um carro, rodagem de carro | Termo norte-americano; primeiro crossover compacto moderno: Toyota RAV4 (1994, monobloco); Nissan Qashqai (2007) definiu o segmento compacto | Japão/EUA/Europa, hoje global | Imagem de SUV sem a penalidade do chassi de longarinas | Toyota RAV4 (1994), Nissan Qashqai (2007), Honda CR-V, Hyundai Tucson |
| **SUV cupê** | SUV com linha de teto fastback inclinada; vendido como premium frente ao SUV padrão | BMW X6, primeira geração (2008) | Alemanha/global | SUV guiado pelo estilo; sacrifica espaço de cabeça e carga pela silhueta | BMW X6 (2008), Mercedes GLE Coupé, Audi Q8 |
| **Pickup** | Picape leve de caçamba aberta; bandeja de carga separada (vs. ute, bandeja integrada) | Anos 1920–30 (base Ford Model T); picapes crew-cab modernas nos anos 1990–2000 | EUA, América Latina, Ásia, Austrália ("bakkie" na África do Sul) | Carga + trabalho + (hoje) uso familiar | Ford F-150, Toyota Hilux (2015: 5.335 mm), Chevrolet S-10, VW Saveiro (Brasil, família Gol) |
| **Ute / coupé utility** | Chassi de sedan de passeio + caçamba **integrada** à carroceria | Austrália, anos 1930 (Ford Australia) | Austrália/Nova Zelândia | Conforto de carro + utilidade de caçamba | Holden Ute VF (2014), Ford Falcon Ute |
| **Van / minivan / MPV** | 2–3 fileiras, bancos reconfiguráveis, teto alto, piso plano, portas traseiras deslizantes, ponto H alto | Minivan: Chrysler Voyager/Dodge Caravan (1984, EUA); MPV: Renault Espace (1984, Europa) | EUA, Europa, Japão | Máximo de pessoas + carga por pegada | Toyota Sienna, Renault Espace (1988: 4.365 mm, Cd 0,34), Chrysler Voyager, Honda N-Box (kei MPV) |
| **Microvan / kei van** | O menor MPV; van/furgão da classe kei | Japão, regras kei (ver linha Kei) | Japão | Pegada mínima, cabine alta e quadrada | Daihatsu Hijet, Suzuki Every |
| **Fastback** | Linha de teto desce **continuamente** até a traseira; curva convexa única e ininterrupta teto→traseira | Carros teardrop dos anos 1930; amplamente disponível no início dos anos 1940 | EUA/Europa | Aerodinâmica + elegância | Porsche 356, Ford Mustang Fastback (1965), Togg T10F (2025: Cd 0,24) |
| **Notchback** | Perfil sedan 3 volumes; inclinação do teto interrompida por porta-malas separado | Termo para sedan vs. fastback; anos 1950– (ex.: alguns Lincoln 1958, VW Type 3) | Global | Praticidade de sedan, traseira formal | VW Type 3 Notchback, Chevrolet Vega notchback coupe |
| **Liftback** | Hatchback com linha de teto/porta traseira **mais horizontal**; a tampa levanta em vez de inclinar | Termo usado pela Toyota em 1973 (Celica Liftback GT); Renault 16 (1965) é frequentemente chamado de primeiro hatchback por engano | França/Japão/global | Visual de sedan + praticidade de hatch | Toyota Celica Liftback (1973), Skoda Octavia, Mazda 6 |
| **Kammback / K-tail** | Traseira desce e é **cortada abruptamente** na vertical; reduz o arrasto (Wunibald Kamm, anos 1930) | Anos 1930 (Kamm); esportivos/eco de produção desde então | Alemanha, global | Eficiência aerodinâmica sem traseira longa | Fiat 850 Coupé (1969), Toyota Prius, Ferrari 250 GTO ("Kamm tail") |
| **Shooting brake** | (Orig. veículo de caça a cavalo) → hoje: wagon de 2/3 ou 5 portas combinando wagon + cupê | Renascimento nos anos 1960–70; uso contemporâneo = wagon esportivo | Reino Unido, Europa | Wagon esportivo; estilo + carga | Volvo 1800ES (1971), Aston Martin DB5 Shooting Brake, Ferrari FF/GTC4Lusso |
| **Limousine** | Carro de luxo com motorista, divisória motorista/passageiros; frequentemente **alongada** (+0,6–1,5 m de entre-eixos); em parte da Europa = sedan 4 portas comum | Anos 1900 (town car / coupé de ville 1908–39); limusines alongadas dos anos 1920 | EUA, Europa, China | Luxo com chofer / cerimonial | Lincoln Town Car stretch, Mercedes Classe S Pullman, ZiL-4104 |
| **Kei car / microcar** | A menor classe japonesa apta a rodovias; **máximos legais desde 1º out 1998: C ≤3,4 m, L ≤1,48 m, A <2,0 m, motor <660 cm³, ~64 PS por acordo de cavalheiros** | Categoria criada em 1949; limites revisados 1949→1998 (2,8 m/150 cm³ → 3,4 m/660 cm³) | Só Japão (doméstico) | Propriedade/imposto baratos, uso em cidade densa, espaço máximo na caixa legal | Honda N-Box, Suzuki Spacia, Daihatsu Tanto, Mazda Carol 360 (1962), Smart K |
| **Muscle car** | Carroceria média + o maior V8 disponível, preço acessível; capô longo, postura larga | Precursores: 1949 Oldsmobile Rocket 88, 1957 Rambler Rebel; **era moderna começa com o Pontiac GTO 1964** (V8 389 como opção do Tempest); era de ouro **1964–72**, encerrada por emissões/seguro + crise do petróleo de 1973 | EUA | Potência democrática: desempenho de arrancada para a rua | Pontiac GTO (1964), Chevrolet Chevelle SS 454 (1970, 450 hp), Dodge Charger (1966), Plymouth Road Runner (1968), Ford Mustang (1964) |
| **Pony car** | Subclasse do muscle: compacto, capô longo/traseira curta, acessível, cupê esportivo | Ford Mustang, **17 abr 1964** | EUA | Mercado jovem: estilo + desempenho a preço baixo | Ford Mustang (1964), Chevrolet Camaro (1967), Pontiac Firebird (1967) |
| **Carro esportivo** | 2 ou 2+2 lugares, dirigido por dirigibilidade/potência; o termo aparece no *The Times* em 1919; primeiro esportivo "de verdade" frequentemente citado: 1914 Vauxhall Prince Henry | Reino Unido/Europa, anos 1910–; global | Europa, Japão, EUA | Prazer de dirigir, leveza, agilidade | Porsche 911, Mazda MX-5, Toyota 2000GT (1967), Honda NSX (1990) |
| **Supercar** | Legal para rua, potência/velocidade/dirigibilidade de pista + exclusividade; tipicamente motor central, 2 lugares, ≥400 bhp / ≥180 mph (regra prática dos anos 1990) | Termo em anúncio da Ensign 6 (1920) e em revistas dos EUA (1965–68) para muscle cars; **Lamborghini Miura (1966) é chamado de primeiro supercar** | Itália, Reino Unido, Alemanha, EUA | Carro-halo, tecnologia de competição | Lamborghini Miura (1966), McLaren F1 (1992), Ferrari 458 Italia, Lamborghini Aventador, McLaren 720S |
| **Hypercar** | Os supercarros de maior desempenho: produção limitada (de 2 a poucos milhares), >€/US$ 1 mi; sem definição fixa | Termo em uso desde os anos 2000 (anos 2010 na imprensa de rua); a classe Hypercar do WEC (desde 2021, máx. 500 kW / mín. 1.030 kg) é uma definição *diferente* | Itália, Reino Unido, França, Suécia | Desempenho máximo + exclusividade | Bugatti Veyron (2005), linhagem Ferrari F40/F50/Enzo, Porsche Carrera GT, Koenigsegg, Pagani Huayra |
| **GT / grand tourer** | Motor dianteiro, tração traseira, 2 portas (2 ou 2+2), suspensão mais macia, espaço para bagagem; feito para cobrir longas distâncias rápido **e** com conforto | Primeiro carro com o nome: Alfa Romeo 6C 1750 (1929); a ideia se firmou no início dos anos 1950 (Lancia Aurelia B20 GT, 1951) | Itália, Reino Unido, Alemanha | Grand touring: velocidade + conforto + bagagem | Lancia Aurelia B20 GT (1951), Ferrari 250 GT Berlinetta, Aston Martin DB11, Bentley Continental GT |
| **Buggy** | Veículo off-road leve, carroceria esparsa | Carruagens buggy séc. XIX–início XX; buggies motorizados nos anos 1960 | EUA, Austrália, Brasil | Diversão off-road, carroceria mínima | VW Country Buggy, Meyers Manx, Gurgel (Brasil) |
| **Targa** | Semi-conversível: painel de teto removível, colunas A e B permanecem | Porsche 911 Targa (1966, marca registrada) | Alemanha | Céu aberto + estrutura de capotamento | Porsche 911 Targa |
| **Históricos (estilo Retro PS1)** | Phaeton, torpedo, barchetta, berlinetta, baquet, runabout, coupé de ville / town car, flower car, hearse — formas abertas / sob encomenda, 1900–1930 | Europa/EUA | — | Carroceria artesanal pré-guerra; usar como presets de era, não famílias separadas | 1914 Humber Torpedo, Ferrari 550 Barchetta, Duesenberg SJ Dual Cowl Phaeton (1937) |

**Implicação de modelagem para o VehicleCraft:** implemente a *linha de teto* como parâmetro (fastback / notchback / liftback / kammback / wagon / shooting-brake) sobre as famílias sedan/hatch/wagon, e o *tipo de carroceria* como a família (sedan, hatch, cupê, wagon, SUV, pickup, van, roadster, muscle, esportivo, supercar, GT, kei, buggy). Isso reproduz o achado da shape grammar de Orsborn de que as classes se misturam e crossovers nascem da mistura de regras de classes (§5).

## 2. Arquitetura / plataformas

### 2.1 Chassi / estrutura — quem carrega a carga

| Tipo | Como funciona | Prós / contras | Uso típico | Datas / exemplos-chave |
|---|---|---|---|---|
| **Chassi de longarinas (body-on-frame)** | Duas longarinas de aço + travessas; carroceria parafusada sobre coxins de borracha; o chassi carrega as cargas, a carroceria pouco contribui para a rigidez | Robusto, reparo/upfit fáceis, alta carga/reboque, grande curso de suspensão; mais pesado, menos rígido, rodagem áspera, menos zonas de deformação | Picapes, SUVs tradicionais, caminhões | Ford F-150, Silverado, Ram, Tahoe, Wrangler, Classe G, Land Cruiser; ~33% dos registros nos EUA em 2020–21 |
| **Monobloco / monocoque** | A casca de chapas de aço soldadas *é* a estrutura: assoalho, soleiras, colunas, trilhos do teto e painéis formam uma caixa fechada; 4.000–5.000 pontos de solda por carro | Mais leve, mais rígido à torção por massa, melhor gestão de energia em colisão, mais espaço interno; mudanças de estilo/reparos caros | Quase todos os sedans, hatches, crossovers e minivans modernos | **Lancia Lambda (1922), primeiro monobloco de produção**; produção em massa do fim dos anos 1950; ~67% dos registros nos EUA em 2020–21; Ford Maverick / Honda Ridgeline são picapes monobloco |
| **Backbone (espinha central)** | Tubo/caixa central único + subchassis | Simples, rígido para o tamanho; empacotamento limitado | Esportivos pequenos / kit cars | Lotus Elan (1962), alguns TVR |
| **Spaceframe tubular** | Gaiola triangulada de tubos de aço/alumínio; painéis não estruturais | Leve, reparável, ferramental barato; intensivo em mão de obra | Corrida, kit cars, esportivos de baixo volume | Ferraris antigas, Lamborghini Diablo, Caterham |
| **Spaceframe de alumínio (ASF)** | Perfis extrudados de alumínio + nós fundidos, colados + rebites autoperfurantes (soldar distorce chapa de alumínio) | Leve + rígido; reparo caro | Sedans/esportivos premium | Audi A8 ASF (1994), Honda NSX (1989), Jaguar XE/XF/F-Type |
| **Monocoque de fibra de carbono** | Banheira de carbono curada em autoclave (<80 kg vs. ~300 kg do equivalente em aço) | Maior rigidez/peso; muito caro | Supercarros/hipercarros, F1 | McLaren MP4/1 de F1 (1981, John Barnard); McLaren F1 de rua (1992); McLaren atuais, Lamborghini Aventador/Revuelto, Ferrari LaFerrari, Koenigsegg, Pagani, Rimac |
| **Skateboard (EV)** | Pacote de baterias plano = assoalho estrutural; motores nos/entre os eixos; carroceria por cima | Centro de gravidade baixo, assoalho plano = espaço interno, AWD fácil, qualquer estilo de carroceria sobre o mesmo skateboard; contrapartidas em reboque/off-road/reparo | A maioria dos BEVs modernos | Conceito GM AUTOnomy (2002, assoalho de 6 pol, célula de combustível), Chevrolet Sequel (2005), conceito Tesla Model S (2009, 7.104 células); Tesla, Rivian, GM Ultium, Hyundai E-GMP |

**Como a arquitetura restringe a forma (use como regras do gerador):**

- Longarinas → assoalho alto, linha de cintura alta, carroceria alta, entre-eixos longo, caçamba/cabine separadas (pickup) — a carroceria fica *sobre* o chassi.
- Monobloco → assoalho baixo, cabine pode ficar *entre* as rodas; dash-to-axle longo só é possível com motor longitudinal (RWD/premium).
- Skateboard → sem túnel de transmissão, sem necessidade de cofre do motor na frente (frunk / cab-forward), coluna A empurrada para a frente do eixo dianteiro, coluna C atrás do eixo traseiro, soleiras grossas (assoalho de bateria) → linha de cintura alta, greenhouse "bunker" (§3.3). Balanço dianteiro curto é possível, mas regras de impacto de pedestres elevam o capô.

### 2.2 Layout do trem de força — posição do motor × rodas motrizes

| Código | Layout | Peso D/T típico | Caráter | Exemplos / história |
|---|---|---|---|---|
| **FF** | Motor dianteiro, tração dianteira | 65/35 | Tração na neve, cabine espaçosa (sem túnel), subesterço; o mais barato e comum desde o fim do séc. XX | Citroën Traction Avant (1934–57, primeiro FWD semi-monobloco de massa, ~760 mil produzidos); Mini (1959, motor transversal + câmbio no cárter — o avanço de empacotamento); a maioria dos hatches/sedans/wagons modernos |
| **FR** | Motor dianteiro, tração traseira | 55/45 | Layout tradicional da maior parte do séc. XX; equilibrado, ganha aderência traseira ao acelerar | A maioria dos carros pré-1980; BMW Série 3, Mazda MX-5, muscle cars, GTs |
| **FMR** | Motor central-dianteiro, tração traseira (motor atrás do eixo dianteiro, à frente do motorista) | ~50/50 | Equilíbrio premium/esportivo, dash-to-axle longo | Corvette (central-dianteiro), Aston Martin, GTs da Ferrari; a maioria dos FR pré-guerra era efetivamente FMR |
| **MR (RMR)** | Motor central (atrás da cabine, à frente do eixo traseiro), tração traseira | 45/55 | Momento polar baixo, melhor equilíbrio; só 2 lugares, bagagem limitada | Lamborghini Miura (1966), Ferrari 458, McLaren 720S, Honda NSX |
| **RR** | Motor traseiro (atrás do eixo traseiro), tração traseira | 35/65 | Tração + frenagem, sobresterço ao aliviar o acelerador | Porsche 911 (RR desde 1963), VW Fusca (pré-2003), Smart Fortwo |
| **F4 / AWD** | Motor dianteiro + 4 rodas motrizes (também M4, R4) | varia | Aderência em todas as superfícies; rali/off-road | Audi quattro, Subaru, a maioria dos SUVs, EVs dual-motor (motores dianteiro+traseiro = AWD de skateboard) |

**Regra do gerador:** layout → dash-to-axle (longo = FR/FMR/MR premium; curto = FF prático), comprimento do capô, posição da cabine, equilíbrio dos balanços dianteiro/traseiro e existência de porta-malas dianteiro / tampa de motor traseira. Em EVs: motor traseiro único = distribuição tipo RR, dual-motor = AWD, sem restrição de comprimento do capô.

### 2.3 Suspensão (partes visíveis: posição da roda, vão do arco, altura de rodagem)

| Tipo | Onde | Rodagem / dirigibilidade | Custo | Melhor para |
|---|---|---|---|---|
| MacPherson | Dianteira (geralmente) | Boa / moderada–boa | Baixo | Carros do dia a dia, desempenho acessível — a suspensão dianteira padrão |
| Duplo A / SLA | Dianteira ou traseira | Boa–excelente / excelente | Alto | Esportivos, sedans premium |
| Multi-link (3+ braços) | Traseira (principalmente) | Excelente / excelente | Alto | Luxo / desempenho |
| Eixo rígido | Traseira (às vezes dianteira) | Fraca–moderada / limitada | Baixo–moderado | Caminhões, off-road, reboque pesado |
| Eixo de torção (semi-independente) | Traseira | Moderada / moderada | Baixo | Carros FWD pequenos (eixo traseiro barato) |
| Pushrod (mola/amortecedor internos via balancim) | Carros de corrida | Empacotamento excelente | Muito alto | F1 / protótipos — visível apenas como bico baixo + suspensão interna |

### 2.4 Evolução por década

| Era | Mudança de arquitetura | Consequência na carroceria |
|---|---|---|
| 1900–20 | Chassi de longarinas, carrocerias artesanais separadas, experimentos de motor traseiro/central (Benz/Daimler, anos 1880) | Altos, estreitos, para-lamas separados, estribos |
| 1920–30 | Monobloco Lancia Lambda (1922); FWD Traction Avant (1934); carrocerias streamline teardrop | Mais baixos, para-lamas integrados, carrocerias pontoon no fim dos anos 1930 |
| 1940–50 | Monobloco em massa do fim dos anos 1950; V8 + automático (Oldsmobile 1940); tailfins (Cadillac 1948) | Carros americanos longos, baixos e largos; cromo, barbatanas no auge em 1959 (45 pol / ~1,2 m) |
| 1960 | FWD transversal (Mini 1959, depois toda a Europa); pony/muscle cars; supercar de motor central (Miura 1966) | Hatches FWD compactos; pony cars de capô longo/traseira curta; supercarros wedge baixos |
| 1970 | Crise do petróleo → downsizing; compactos FWD japoneses; SUVs monobloco (Cherokee 1974/84) | Quadrados, linhas duras, menores; tetos de vinil, grandes cupês de luxo desaparecem |
| 1980 | Aerodinâmica vira disciplina de engenharia (túneis de vento); quadrado + wedge; regra sealed-beam dos EUA relaxada em 1983 → lâmpadas de bulbo substituível | Faróis e vidros flush, Cd cai de ~0,45 para ~0,30 |
| 1990 | Plataformas globais compartilhadas (plataforma A da VW); spaceframe de alumínio (NSX/A8); boom dos SUVs (Explorer 1991, RAV4 1994) | "Bio-design" arredondado, cab-forward, ascensão de SUV/crossover |
| 2000 | Modularidade total: **MQB (2012)**, TNGA (2015); banheiras de carbono em supercarros; conceitos skateboard (GM 2002) | Silhuetas EV de arco único começam; grades grandes; assinaturas LED |
| 2010 | MQB/TNGA/MEB/E-GMP; skateboard em produção (Tesla Model S 2012, Model 3/Y) | Maçanetas flush, barras de luz de largura total, grades EV fechadas |
| 2020 | Só plataformas EV dedicadas; 800 V (E-GMP), cell-to-body, software-defined | Cab-forward, cintura alta, soleiras grossas, "rosto" de barra de luz substitui a grade |

### 2.5 Plataformas modulares — o análogo real dos "módulos compartilhados"

| Plataforma | Montadora / estreia | Pontos duros fixos | Variável | Modelos |
|---|---|---|---|---|
| **MQB** (Modularer Querbaukasten) | VW Group, Golf Mk7, fim de 2012; investimento de ~US$ 8 bi | Eixo dianteiro, caixa de pedais, posição do motor | Entre-eixos, bitola, balanços, comprimento | Golf, Audi A3/TT, SEAT León, Skoda Octavia/Superb, Passat B8, Arteon, Atlas, Touran; MQB A0 (2016: Polo, T-Cross, A1, Ibiza, Kamiq, Fabia), MQB A0 IN (2019/2021, Índia: Kushaq, Slavia, Taigun) |
| **MLB** | VW Group, longitudinal | Motor longitudinal, eixo dianteiro | Entre-eixos, largura | Audi A4/A6/Q5, Porsche Macan |
| **TNGA** | Toyota, 2015 (Prius/Camry) | Altura do assento / ponto H, relações entre componentes | Entre-eixos, largura, trem de força | Camry, RAV4, Prius, Corolla; antes da TNGA ~100 variantes de plataforma; em 2020, cinco plataformas TNGA sustentavam >50% das vendas da Toyota |
| **e-TNGA** | Toyota/Subaru, 2021– | Variante skateboard EV | — | bZ4X, Subaru Solterra, Lexus RZ |
| **MEB** (Modularer Elektrik-Baukasten) | VW Group, 2019– | Skateboard EV, motor traseiro | Entre-eixos, tamanho da bateria | ID.3, ID.4, ID.Buzz, Cupra Born, Skoda Enyaq, Audi Q4 e-tron |
| **E-GMP** | Hyundai–Kia, 2 dez 2020 | Skateboard 800 V | Entre-eixos, bateria, motor(es) | Ioniq 5/6, Kia EV6/EV9, Genesis GV60 |
| **CMA** | Volvo/Geely | Modular compacta | — | Volvo XC40, Polestar 2, Lynk & Co |
| **Ultium** | GM | Skateboard, células Ultium | — | Cadillac Lyriq, GMC Hummer EV, Chevrolet Equinox EV |
| **STLA / PPE / SSP** | Stellantis / Audi-Porsche / VW | Plataformas EV de nova geração | — | (anos 2020, em implantação — verificar o status atual antes de citar) |

**Lição para o VehicleCraft:** uma plataforma = *pontos duros fixos + dimensões variáveis*. Isso é exatamente um preset paramétrico: fixe as relações eixo dianteiro/pedais/ponto H e varie entre-eixos, bitola, balanços e linha de teto. O "eixo dianteiro + caixa de pedais + motor fixos" da MQB é uma restrição diretamente implementável.

## 3. Blueprints / dimensões — parâmetros procedurais

### 3.1 Como ler um blueprint (para o gerador, não só para modelar)

- **Vistas:** F (frente), T (topo), R (traseira), S (lateral) — o padrão do the-blueprints.com e do carblueprints.info. Alinhe todas as vistas pelos **centros das rodas, linha do teto e comprimento total**; blueprints nunca batem perfeitamente entre vistas — escolha a vista lateral como mestra.
- **Fontes de dimensões que publicam números de verdade:** press kits das montadoras (o melhor, por modelo), auto-data.net (comprimento/largura/altura/entre-eixos/bitolas dianteira+traseira/balanços/vão livre/Cd/círculo de giro/ângulos de ataque e saída — a tabela gratuita mais completa encontrada), o guia da GB Vehicle Leasing (faixas por segmento) e o dataset paramétrico DrivAerNet++ (§5, 26 parâmetros com limites).
- **Bibliotecas de blueprints:** https://www.the-blueprints.com/ (raster gratuito, vetor pago; F/T/R/S por modelo, catálogo histórico enorme), https://carblueprints.info/ (gratuito, por marca — ex.: Toyota 467, BMW 395, Nissan 435, Fiat 513 desenhos listados), DrawingDatabase (drawingdatabase.com, listado em listas da comunidade — não verificado diretamente nesta rodada).

### 3.2 Tabela mestra de dimensões — faixas típicas por tipo (mm, salvo indicação)

> **Como ler:** faixas típicas compiladas de GB Vehicle Leasing, dados de segmento Alibaba/EPA e exemplos por modelo do auto-data.net. O segmento (A/B/C/D) desloca um tipo em ±300–500 mm de comprimento; use as *âncoras por modelo* na última coluna como sementes de preset e as faixas apenas como limites de randomização. Largura sem espelhos, salvo indicação; bitola ≈ largura − 150–250 mm.

| Tipo | Comprimento | Largura | Altura | Entre-eixos | Bitola D/T | Vão livre | Cd típico | Aro / Ø total do pneu | Âncoras |
|---|---|---|---|---|---|---|---|---|---|
| Kei / microcar | ≤3.400 (máx. legal) | ≤1.480 | <2.000 | 2.000–2.520 | ~1.300–1.400 | 140–170 | 0,30–0,38 | 13–15 pol / 580–620 | Honda N-Box; máximos legais 3.400×1.480×<2.000, <660 cm³ |
| City car (seg. A) | <3.300 | 1.450–1.650 | 1.400–1.500 | 2.300–2.450 | ~1.400 | 140–160 | 0,30–0,35 | 14–15 pol / ~600 | Fiat 500: 3.571 mm |
| Hatch supermini (subcompacto) | 3.300–4.000 | 1.650–1.800 | 1.400–1.550 | 2.450–2.550 | 1.450–1.500 | 140–160 | 0,30–0,33 | 15–16 pol / 620–640 | Corsa 2012: 3.999×1.737×1.488, WB 2.511, Cd 0,32 |
| Hatch compacto (seg. C) | 4.100–4.500 | 1.700–1.800 | 1.400–1.550 | 2.550–2.700 | 1.500–1.570 | 140–160 | 0,28–0,32 | 16–17 pol / 630–650 | Classe VW Golf; Honda Civic hatch |
| Sedan compacto | 4.300–4.600 | 1.750–1.800 | 1.430–1.480 | 2.650–2.750 | 1.550–1.570 | 140–155 | 0,26–0,30 | 16–17 pol / 630–650 | Kia Cerato 2012: 4.560×1.780×1.445, WB 2.700, Cd 0,27 |
| Sedan médio | 4.600–4.900 | 1.800–1.870 | 1.440–1.480 | 2.750–2.900 | 1.580–1.620 | 130–155 | 0,24–0,29 | 17–18 pol / 650–670 | Toyota Camry; Hyundai Grandeur 2011: 4.910×1.860×1.470, WB 2.845, Cd 0,29 |
| Sedan grande / executivo | 4.900–5.300 | 1.860–1.950 | 1.450–1.500 | 2.900–3.100 | 1.600–1.650 | 130–150 | 0,22–0,28 | 18–20 pol / 660–690 | Mercedes Classe S; Lucid Air Cd 0,197, Tesla Model S Cd 0,208, EQS Cd 0,20 |
| Cupé (2 portas) | 4.200–4.700 | 1.800–1.900 | 1.300–1.400 | 2.450–2.750 | 1.550–1.600 | 120–140 | 0,29–0,34 | 17–19 pol / 640–670 | Camaro 1966: 4.691×1.842×1.295, WB 2.743, Cd 0,47 (histórico); Mini Coupé 2011: 3.728 mm, WB 2.467 |
| Conversível / roadster | 3.900–4.500 | 1.730–1.900 | 1.230–1.350 | 2.300–2.650 | 1.500–1.640 | 110–130 | 0,32–0,37 | 17–19 pol / 630–660 | Audi R8 Spyder 2011: 4.431×1.904×1.244, WB 2.650, vão 110, Cd 0,37; classe MX-5 ~3.915 mm |
| Wagon / estate | 4.500–5.000 | 1.750–1.900 | 1.400–1.550 | 2.650–2.900 | 1.490–1.560 | 120–160 | 0,29–0,33 | 16–18 pol / 640–670 | Astra wagon 2004: 4.515×1.753×1.496, WB 2.703, Cd 0,32 |
| Fastback / liftback | 4.600–4.900 | 1.800–1.900 | 1.400–1.560 | 2.700–2.900 | 1.550–1.620 | 130–165 | 0,21–0,28 | 17–19 pol / 650–680 | Togg T10F 2025: 4.830×1.881×1.555, WB 2.890, Cd 0,24 |
| SUV compacto / CUV | 4.200–4.700 | 1.800–1.860 | 1.580–1.700 | 2.600–2.700 | 1.550–1.600 | 160–200 | 0,28–0,35 | 17–19 pol / 690–730 | Omoda 5 (2023): 4.400×1.830×1.588, WB 2.630, Cd 0,281; classe RAV4 |
| SUV médio | 4.700–4.900 | 1.850–1.920 | 1.650–1.750 | 2.700–2.850 | 1.600–1.650 | 180–210 | 0,30–0,35 | 18–20 pol / 720–760 | Kia Sorento 2018: 4.800×1.890×1.685, WB 2.780, Cd 0,33; Antara 2006: 4.576 mm, WB 2.707, Cd 0,38 |
| SUV grande / off-road | 4.800–5.300 | 1.900–2.000 | 1.750–1.950 | 2.750–3.050 | 1.600–1.700 | 200–280 | 0,33–0,45 | 18–22 pol / 760–820 | Toyota Land Cruiser; Fortuner: 4.795 mm, vão 279 (225 global); Classe G Cd 0,54, Defender 2008 Cd 0,59, Hummer H2 Cd 0,57 |
| Minivan / MPV | 4.400–5.100 | 1.750–1.900 | 1.600–1.800 | 2.580–3.050 | 1.470–1.600 | 125–160 | 0,30–0,35 | 16–18 pol / 650–700 | Renault Espace 1988: 4.365×1.777×1.660, WB 2.580, Cd 0,34; classe Sienna WB ~3.020 |
| Pickup média | 5.000–5.400 | 1.850–1.900 | 1.750–1.850 | 3.000–3.100 | 1.530–1.560 | 200–295 | 0,36–0,42 | 16–18 pol / 760–790 | Hilux 2015: 5.335×1.855×1.815, WB 3.085, vão 293, Cd 0,394 |
| Pickup full-size (meia tonelada) | 5.180–6.100 | 1.950–2.050 | 1.750–1.950 | 3.300–3.700 | 1.650–1.750 | 200–260 | 0,32–0,42 | 17–22 pol / 780–850 | Classe F-150: ~5.180 mm (204 pol), WB ~3.300 mm (130 pol); Ram 1500 até >6.100 mm |
| Esportivo | 4.200–4.500 | 1.800–1.900 | 1.250–1.350 | 2.550–2.700 | 1.550–1.650 | 100–130 | 0,29–0,36 | 18–20 pol / 640–670 | Classe Porsche 911; Toyota 2000GT (1967) |
| Supercar / hypercar | 4.300–4.800 | 1.900–2.050 | 1.100–1.250 | 2.600–2.800 | 1.600–1.700 | 90–120 | 0,30–0,38* | 19–21 pol / 660–700 | Lamborghini Miura/Aventador, McLaren 720S; *Cd alto é frequentemente troca deliberada por downforce (Ariel Atom Cd 0,40) |
| GT | 4.600–4.900 | 1.850–1.950 | 1.300–1.400 | 2.700–2.900 | 1.580–1.650 | 110–130 | 0,27–0,33 | 19–20 pol / 660–690 | Aston Martin DB11, Bentley Continental GT, Ferrari Roma |
| Muscle / pony car | 4.600–4.900 | 1.850–1.950 | 1.300–1.400 | 2.700–2.800 | 1.500–1.600 | 130–150 | 0,35–0,47 (hist.) | 15–20 pol / 660–700 | Mustang/Camaro/Challenger; âncora Camaro 1966 acima |
| Buggy / diversão off-road | 3.000–4.000 | 1.600–1.800 | 1.400–1.600 | 2.000–2.400 | ~1.400–1.500 | 200–300 | 0,45–0,70 | 15–17 pol / 700–800 | Meyers Manx, VW Country Buggy (sem padrão único — usar como limites frouxos) |

**Cd por tipo — use como parâmetro derivado (não modelado):** carro moderno médio 0,25–0,30; sedan EV aero 0,197–0,23 (Lucid Air 0,197, Model S 0,208, EQS 0,20); sedan 0,24–0,29; hatch/liftback 0,23–0,32; SUV/CUV 0,28–0,35 moderno, 0,35–0,45 quadrado/tradicional (lista da Wikipedia); pickup 0,32–0,42; cupê esportivo com asa de pista 0,33–0,36; 4×4 quadrado + bagageiro 0,52–0,58; históricos (1930–60) 0,46–0,51 (Fusca 0,48, 2CV 0,51, Camaro 1966 0,47). A variação entre túneis de vento chega a ±5% para o mesmo carro — nunca apresente Cd com 3 casas decimais como "verdade" sem a fonte do túnel.

### 3.3 Regras de proporção — as verificações que fazem o carro gerado parecer certo

Verificado ao vivo em https://www.thegracefulapex.com/essays/perfect-proportions (E46 M3 vs. Tesla Model Y, 2026-12-04) + https://eathealthy365.com/defining-the-car-side-profile-in-automotive-art/ + https://www.skillsdirectory.com/skills/developerz-ai-automotive-designer

| Regra | Fórmula / alvo | Esportivo | Normal / família | Crossover / SUV |
|---|---|---|---|---|
| **Entre-eixos ÷ comprimento** | WB / L, **por segmento** (corrigido, Apêndices A e C) | Cupê/esportivo 54–60% (911: 54,2%) | Sedan 58–61%; hatch 61–65% | SUV 57–61%; picape 57–64% conforme cabine/caçamba; kei 70–74%. A banda única 58–63% é sedan-cêntrica: GR Yaris 64,1% e Hilux 57,9% são reais e caem fora (tabela completa de 22 segmentos no Apêndice C) |
| **Altura ÷ Ø do pneu** | H / D_pneu (não o aro) | **1,9–2,1×** esportivos baixos (911: 1,94×) | **2,1–2,4×** — quase todo carro moderno (19 de 28 âncoras entre 2,16 e 2,44) | **2,28–2,40×** SUV/crossover medido (Model Y 2,28×, Corolla Cross 2,35×). Acima de 2,5× só kei/city/populares anos 80 — calibrado na Fase 3 (Apêndice C) |
| **Greenhouse ÷ altura** | Altura do vidro / altura total | **35–42%** (esportivos) | ~30–35% | 25–32% (cintura alta + soleiras grossas = "bunker") |
| **Colunas vs. eixos** | A base da coluna A aponta para o centro do eixo dianteiro; a coluna C começa sobre o eixo traseiro | Manual (M3) | Coluna A perto do eixo | Regras de EV/pedestres empurram a A para a frente do eixo e a C para trás do eixo traseiro (Model Y) — a cabine ultrapassa o entre-eixos |
| **Balanços ÷ comprimento** | Balanço dianteiro / traseiro / L | Dianteiro 17–19%, traseiro 21–22% nas duas âncoras (M3 D 17,2% / T 22,0%; Model Y D 18,6% / T 21,1%) | Mesma faixa | Mesma faixa — é a altura/superfície, não o comprimento do balanço, que cria a ilusão de "nariz longo" |
| **Dash-to-axle** | Eixo dianteiro → base do para-brisa | **Longo** = RWD/premium/potência (FR/FMR) | **Curto** = FWD/eficiente (FF) | Curto–médio |
| **Roda vs. carroceria** | Ø do pneu vs. altura lateral da carroceria (soleira→cintura/teto) | Clássico ≈ 1:2 | ~1:2,2 | ~1:2,6–3,0 |
| **Folga do arco** | Raio do pneu → raio do arco | Folga uniforme de 20–60 mm (típico; verificar por classe) | Mesma | Maior no off-road (curso da suspensão) |

**Outros parâmetros de ponto duro para expor (dos 26 do DrivAerNet++ + 7 do VehicleSDF + 23 do Orsborn):** comprimento, largura, altura, entre-eixos, balanços dianteiro/traseiro, bitolas dianteira/traseira, vão livre, altura do teto, início/fim de para-brisa, teto e vidro traseiro (como frações do comprimento), ângulo do difusor, ângulo de rampa/tampa do porta-malas, posição do espelho, posição da maçaneta, altura + inclinação da beltline, ângulos das colunas A/B/C, tumblehome (inclinação interna do vidro lateral), altura da linha de caráter, diâmetro + largura da roda, raio do arco = raio do pneu + folga. O DrivAerNet++ varia esses parâmetros por *morphing boxes + morphing direto* com amostragem Optimal Latin Hypercube — uma estratégia de randomização pronta para os veículos aleatórios com seed do VehicleCraft.

**Matemática do pneu (exata, use no código):** flanco (mm) = largura × perfil/100; diâmetro total (mm) = aro (pol) × 25,4 + 2 × flanco; circunferência = Ø × π. Exemplos resolvidos: 225/45R17 → 634 mm; 205/55R16 → 632 mm; 265/65R17 → 776 mm. Aros por tipo: compacto 15–17 pol, sedan/cupê 16–19 pol, crossover/minivan 17–20 pol, SUV/pickup 18–22 pol, esportivos 18–21 pol. Medidas comuns: compacto 185/65R15, 195/55R16; sedan 205/55R16, 215/55R17; SUV 225/65R17, 235/60R18; pickup 265/70R17, 275/65R18; esportivo 225/40R18, 245/35R19.

**Ângulos de coluna — CORREÇÃO (Apêndices A/B):** a inclinação da coluna A em sedans é de **25–35° a partir da horizontal = 55–65° a partir da vertical** (a redação original dizia "da vertical" — errado). O código (`windshieldRakeDegrees` 40–68° da vertical, padrão 56°) está certo. Rake por era (da vertical): 1940–50: 20–35° · 1960–70: 35–45° · 1980: 45–55° · 1990–2010: 55–65° · 2020: 60–70°. **Não existe tabela publicada de ângulos B/C** — faixas de projeto no Apêndice B. DLO = contorno do vidro; a subida da beltline em mm por era não tem valor publicado (faixas de projeto no Apêndice B).

## 4. Linguagem de design e peças por era e região

### 4.1 Linha do tempo dos estilos (década × assinatura)

| Década | Linguagem dominante | Peças / sinais-assinatura | Carros icônicos |
|---|---|---|---|
| 1920 | Clássica / artesanal; para-lamas separados, estribos, radiadores verticais | Faróis redondos, aros cromados, rodas de madeira/aço, carrocerias phaeton/torpedo | Ford Model T/A, Duesenberg, Bugatti Type 35 |
| 1930 | Streamlining; carrocerias pontoon; teardrop | Para-lamas integrados, traseiras inclinadas, Kamm tail (anos 1930), primeiros pop-ups (Cord 810, 1935) | Chrysler Airflow (1934), VW Fusca (1938, Cd 0,48), Cord 810 |
| 1940–50 | Otimismo pós-guerra; **tailfins**, cromo, era do jato | Tailfins do Cadillac 1948 (Harley Earl, inspiração no Lockheed P-38), auge em 1959 (barbatanas ~45 pol / 1,2 m, lanternas a ~4 pés do chão); faixas brancas, para-brisas envolventes, para-choques Dagmar | Cadillac Eldorado (1959), Chevrolet Bel Air, Porsche 356, Jaguar XK120, Ferrari 250 Testa Rossa |
| 1960 | Muscle + pony + esportivos europeus; estilo **Coke-bottle** (Raymond Loewy, Studebaker Avanti 1962 — cintura estreita, extremidades arredondadas) | Capô longo/traseira curta, entradas de ar no capô, faróis ocultos/pop-up, para-choques cromados, tetos de vinil no fim da década | Mustang (1964), GTO (1964), Camaro (1967), Jaguar E-Type, Lamborghini Miura (1966), BMW 2002 |
| 1970 | Crise do petróleo → downsizing; linhas duras, wedge; ascensão japonesa | Faróis sealed-beam retangulares, para-choques pretos (5 mph), janelas opera, vinil, grafismos ousados, cores terrosas + vivas (Porsche 911 em 39 tonalidades) | Datsun 240Z, Toyota Celica/2000GT, VW Golf (1974), Lamborghini Countach (wedge), Fiat 147 (1976, Brasil) |
| 1980 | Quadrado + wedge aerodinâmico; sobriedade de segurança/economia | Faróis e vidros flush, pop-ups por toda parte (Corvette, NSX, MX-5, F40, Countach), para-choques na cor da carroceria, painéis digitais | Audi Quattro, BMW M3 E30, Honda NSX (1990), Ferrari F40 (1987), VW Gol GTi (1989, Brasil, primeiro nacional com injeção eletrônica) |
| 1990 | "Bio-design" arredondado, cab-forward; boom dos SUVs | Faróis projetores HID, lanternas de lente transparente, para-choques integrados, rodas de liga de série, primeiras lanternas LED | Toyota RAV4 (1994), Ford Explorer (1991), McLaren F1 (1992), Dodge Viper, VW Palio (1996, primeiro carro global nascido no Brasil) |
| 2000 | Revival retrô + flame surfacing (Bangle/BMW); grades grandes começam | DRLs LED, anéis angel-eye (BMW), projetor + LED, cromo de volta, retrô: Mini (2001), Fusca, Mustang (2005), Fiat 500 (2007) | BMW Série 7 (E65), Chrysler 300, grade Singleframe da Audi, Nissan GT-R (2007) |
| 2010 | Vincos afiados, teto flutuante, assinaturas de luz | Barras de luz traseiras de largura total (Porsche 991, 2011–), LED matrix, colunas escurecidas ("teto flutuante"), grades enormes (rim BMW +40% no facelift do Série 7 2019; spindle da Lexus) | Tesla Model S (2012), Range Rover Evoque, Kia Stinger, Hyundai Ioniq |
| 2020 | Silhueta EV de "arco único"; luz = identidade; grade → tela/painel | Barras de luz dianteiras+traseiras de largura total, maçanetas flush, grades fechadas/iluminadas (painel de inteligência do BMW iX; grade de 942 pontos da Mercedes GLC 2025), faróis pixel/matrix/DMD, espelhos por câmera (mercados limitados) | Lucid Air, Tesla Model Y, Hyundai Ioniq 5 (pixel retrô), BYD Seal, Mercedes EQS (Cd 0,20) |

### 4.2 Evolução dos faróis — a tabela do módulo `lights`

| Era | Tecnologia | Forma / assinatura | Notas para a geração procedural |
|---|---|---|---|
| Antes de 1910 | Lâmpadas de acetileno / óleo / querosene (das carruagens) | Lanternas externas, latão | Só estilo Retro |
| 1912–1930 | **Farol elétrico** (Cadillac Model 30, 1912, primeiro de série); filamento duplo baixo/alto 1915/1924; interruptor de pé 1927 | Redondos, separados, em hastes e depois integrados aos para-lamas | Redondo Ø ~170–200 mm |
| 1939–1983 | **Sealed-beam** (1939; obrigatório nos EUA 1940–83) — bulbo+refletor+lente numa unidade selada descartável | Redondo de 7 pol, depois retangular; aros cromados | Carros americanos *precisam* ser redondos/retangulares nesta era; é isso que explica a gambiarra dos pop-ups |
| 1935–2004 | **Pop-up / ocultos** — Cord 810 (nov 1935, manivela manual), conceito Buick Y-Job (1938, primeiro motorizado), Lotus Elan (1962, primeiro motorizado de produção) | Nariz flush quando desligado; alojamento giratório (Miura/928), recolhimento no capô (Corvette 1963–2004), painéis de grade (Charger 1966–70, Riviera 1965) | **Últimos carros de volume: Corvette C5 e Lotus Esprit, 2004.** Não foram proibidos formalmente — morreram por custo/peso + regras europeias de pedestres (sem protuberâncias acima do para-choque; devem recolher no impacto) |
| 1962– | **Halogênio** (primeiro em 1962; padrão nos anos 1970) | Mais brilho, alojamentos retangulares possíveis | Farol retangular = assinatura dos anos 1970–80 |
| 1990– | **HID / xenônio** (início dos anos 1990, primeiro no luxo) + lente **projetora** (ex.: Nissan 300ZX Z32, 1990) | Projetor redondo pequeno + lente transparente; luz branco-azulada | Projetor = assinatura premium dos anos 1990 |
| Meados dos 2000– | **LED** (primeiros de produção em meados dos anos 2000) | Tiras finas, assinaturas de forma livre, DRL "sobrancelha"/"angel eye" | Permite qualquer forma — a assinatura DRL vira a identidade da marca |
| 2010– | **Matrix LED / feixe adaptativo (ADB)** — segmentos individualmente apagáveis; ADB permitido nos EUA pela NHTSA em 2022 | Blocos segmentados, visual pixelado | Matrix = premium dos anos 2010 em diante |
| 2020 | **Digital / laser / DMD** — Audi Digital Matrix LED: **1,3 mi de microespelhos por farol**; Porsche HD Matrix: **32.000 pixels micro-LED**, alcance de 600 m; Mercedes Multibeam Digital: **>1 mi de pixels**, projeta símbolos no asfalto; BMW Laserlight | Tipo projetor, pode pintar guias de faixa/avisos no asfalto | Só futuro/flagship; light-bar + DRL = mainstream dos anos 2020 |
| 2020 | **Barra de luz de largura total** (dianteira + traseira) | Tira contínua, enfatiza a largura | Pioneira: Lincoln Mark VIII 1993 (traseira); popularizada pelo Porsche 991; hoje padrão da indústria, sobretudo em EVs, onde a luz substitui a grade |

**Outras peças por era (parametrizar como conjuntos de estilo, não malhas únicas):**

- **Grade:** 1903 primeiras grades (escudos de cascalho para radiadores expostos) → arco (1900–20) → sino/dividida (1930–40) → cromo egg-crate/dividida (1950–60) → escurecida / cor da carroceria (1970–80) → rostos de marca (2000–: rim BMW, Singleframe Audi, spindle Lexus — conceito LF-Gh 2011, GS 2012 —, 7 fendas Jeep, escudo Alfa, ferradura Bugatti) → **enorme + iluminada (2010–20)** → **fechada / cor da carroceria / painel de sensores nos EVs** (Tesla/Rivian sem grade; rim fechado do BMW iX; spindle do Lexus RZ como painel da carroceria, 2022). Persianas ativas de grade (Hyundai Mobis, 2021) fecham pela aerodinâmica.
- **Lanternas traseiras:** anos 1950 barbatanas cromadas + lentes bala → 1960 largura total / sequenciais (Thunderbird) → 1980 acabamento preto → 1990 transparentes/fumê "Altezza" → 2000 LED → 2010– barra de luz de largura total + setas animadas.
- **Para-choques:** lâminas de aço cromadas (até os 1970) → plástico preto 5 mph (1970–80, EUA) → integrados na cor da carroceria (1990–) → difusor + placa de proteção + cheios de sensores (2010–).
- **Maçanetas:** puxador cromado (até os 1980) → levantar/aba na cor da carroceria (1990–2000) → flush/retátil (Tesla, 2010–) → ocultas/toque (EVs).
- **Espelhos:** haste cromada → plástico preto → cor da carroceria + seta integrada (2000) → rebatíveis + câmera (2010) → espelho por câmera (mercados limitados, 2020).
- **Arcos de roda:** redondos + friso cromado (1950–60) → quadrados/alargados (1970–80, muscle/off-road) → alargados na cor da carroceria (1990–) → revestimento preto nos crossovers (2010–) → calotas aerodinâmicas flush (EVs).
- **Spoiler / difusor:** ducktail (1960–70, Porsche) → whale-tail / asas biplano (1980–90) → lábio integrado + spoiler traseiro ativo (2010) → difusor de assoalho completo + aero ativa (supercarros/EVs).
- **Detalhes-assinatura para virar parâmetro (não cópias de marca):** Hofmeister kink (quebra da coluna C, BMW 1500 Neue Klasse 1961 — sinal estrutural + de tração traseira, amplamente copiado); teto flutuante (colunas escurecidas); cintura Coke-bottle; Kamm tail; tumblehome.

### 4.3 Design por região

| Região | Caráter | História / motores | Sinais-assinatura | Modelos de referência |
|---|---|---|---|---|
| **Americana** | Grande, cromo, V8, longo/largo; tailfins → muscle → caminhões/SUVs | Prosperidade pós-guerra + rodovias interestaduais; combustível barato até 1973; pony/muscle nos anos 1960; domínio de caminhões/SUVs desde os 1990 | Tailfins, cromo, capô longo, grade grande, proporções V8, picapes crew-cab | Cadillac Eldorado (1959), Mustang (1964), Corvette (pop-ups 1963–2004), F-150, Jeep Wagoneer (1963) |
| **Europeia** | Compacta, elegante, guiada pela dirigibilidade; sedans premium + hot hatches + wagons | Ruas estreitas, combustível caro, autobahn/autostrada; herança de carroceria artesanal (Itália/Reino Unido/França/Alemanha) | Proporções justas, cultura wagon/estate, diesel → EV, cromo contido, Hofmeister kink, rostos Singleframe/rim/spindle | VW Golf, BMW Série 3, Mercedes Classe S, wagon Volvo, Fiat 500, Renault 4/16 |
| **Japonesa** | Eficiente, confiável, compacta; kei como forma legal; guiada pela tecnologia | Lei kei de 1949; boom de exportação na crise do petróleo (1970); tecnologia da era bolha (NSX, GT-R); liderança híbrida (Prius 1997) | Kei vans altas e quadradas, superfícies limpas, esportivos pop-up (AE86 Trueno, MX-5, NSX), aero híbrida (Prius Kammback) | Toyota 2000GT (1967), Datsun 240Z, Honda NSX, Mazda MX-5, Toyota Prius, Honda N-Box |
| **Brasileira** | Robusta, acessível, adaptável; modelos locais únicos sob proibição de importações (1964–85, período militar + protecionismo) | Fusca produzido de 1958–96; engenharia local: álcool/flex, durabilidade para estradas ruins, picapes compactas | Hatches práticos e quadrados, picapes compactas (Saveiro/Strada), flex, vão livre alto em carros pequenos | VW Gol (1980, best-seller por 27 anos), Chevrolet Opala (1968), Fiat Uno (1984), Fiat 147 (1976, primeiro FWD + primeiro carro a álcool do Brasil), VW SP2 (1972), VW Brasília, Fiat Palio (1996, nascido no Brasil), Puma GTB, Brasinca Uirapuru (1966, testado em túnel de vento) |
| **Coreana** | De cópias econômicas (1990) a líderes de design (2010–) | Hyundai fundada em 1967; Kia + Peter Schreyer (ex-Audi) → **grade tiger-nose** (fim dos 2000); era Luc Donckerwolke: Hyundai "sexy/esportiva", Kia "jovem/cool", Genesis "haute couture"; "peças de xadrez, não bonecas russas" — um rosto distinto por modelo/segmento | Tiger-nose → tiger-face/máscara, padrões parametric jewel (Hyundai), lâmpadas de duas linhas (Genesis), luzes pixel (Ioniq 5) | Kia Sorento (DRL tiger eyeline), Hyundai Sonata, Ioniq 5/6, Kia EV6/EV9, Genesis GV60 |
| **Chinesa** | De cópia/barato (2000) a líder de design EV (2020) | BYD, NIO, XPeng, Li Auto; "ocean" / dragon-face (BYD), interiores minimalistas influenciados pela Tesla, rostos de barra de luz | Luzes de largura total, grades fechadas, telas grandes, sedans EV aerodinâmicos | BYD Seal/Atto 3, NIO ET5, XPeng P7, YangWang U8 |

## 5. Técnicas de modelagem de carros

### 5.1 Comparação de técnicas

| Técnica | Como funciona | Forças | Fraquezas | Melhor para / ferramentas |
|---|---|---|---|---|
| **Polígonos / box modeling** | Começa de cubo/plano, extruda/corta loops/bisela até a forma | Controle total, pronto para jogo, iteração rápida | Difícil obter reflexos Classe A; exige disciplina de topologia | Jogos, tempo real, malhas procedurais estilo VehicleCraft — Blender, Maya, 3ds Max |
| **Superfície de subdivisão (Sub-D)** | "Gaiola" low-poly + modificador Subdiv (OpenSubdiv/TurboSmooth; Ctrl+1/2 no Blender) | Superfícies orgânicas suaves a partir de poucos polígonos; vincos por peso de aresta/loops de suporte | Pinçamento em polos/triângulos; exige quads limpos | **O padrão para exteriores de carro em Blender/Maya/Max** — ver fluxo §5.2 |
| **NURBS** | Curvas/superfícies matematicamente exatas (pontos de controle, pesos, nós); continuidade G2 | Suavidade perfeita, precisão de manufatura, Classe A | Não é renderizável/pronto para jogo diretamente; a tesselação gera malhas densas, não-manifold e irregulares | Design de estúdio + engenharia: Alias AutoStudio, Rhino, CATIA, NX, SolidWorks |
| **Splines / baseado em blueprint** | Blueprints ortográficos F/T/R/S como referência; traçar linhas de caráter, loft de seções ao longo de X | Proporções precisas, repetível | Blueprints nunca batem perfeitamente entre vistas; exige alinhamento pelos centros das rodas | O ponto de partida universal de qualquer modelo de carro (ver §5.2) |
| **Fotogrametria / escaneamento** | Fotos ou escâner LiDAR/luz estruturada → malha densa → retopologia | Precisão do carro real, captura rápida | Ruidosa, polycount enorme, exige limpeza/retopo, sem fluxo de arestas limpo | Referência, patrimônio, scans para jogos; depois retopo para Sub-D |
| **Conversão de CAD** | NURBS (STEP/IGES/Parasolid) → tesselar → limpar/retopo | Verdade de engenharia | Tesselação: triângulos densos/irregulares, arestas não-manifold, faces de área zero; exige controle de corda/desvio | Visualização OEM, configuradores (guias 88cars3d) |
| **Paramétrico / procedural** | Parâmetros + regras geram a geometria (Grasshopper, Houdini, Geometry Nodes, código) | Variantes infinitas, com seed/determinístico, LODs + colisores da mesma especificação | Exige boa topologia-base + sistema de restrições; risco de resultado "tudo igual" | **A abordagem central do VehicleCraft** — ver §5.3–5.4 |
| **Generativo / ML** | Modelos de espaço latente (VAE/Difusão/DeepSDF) treinados em datasets de carros; substituto prevê o Cd | Formas novas, otimização consciente de Cd, rápido vs. CFD | Exige dataset grande + malhas watertight; difícil controlar peças exatas | Pesquisa + exploração de conceito (§5.5) |

### 5.2 Fluxo de trabalho — Blender (o caminho mais documentado, diretamente relevante para a saída GLB do VehicleCraft)

1. **Referência:** reúna blueprints F/S/T/R (the-blueprints.com, carblueprints.info) + fotos. Alinhe no Blender como imagens de referência (Shift+A → Image → Reference), opacidade reduzida, todas as vistas alinhadas por centros de roda/teto/comprimento. *Um erro de alinhamento de 1% vira 20% de dor de cabeça depois* (vários tutoriais).
2. **Blockout:** comece de um único vértice (cubo com merge → extrudar ao longo das linhas de caráter) *ou* de um cubo/plano esticado. Ligue o **Espelho** cedo (clipping ligado) — modele metade do carro.
3. **Gaiola mestra / malha-guia (método profissional):** construa uma "gaiola mestra" bem low-poly só da carroceria principal (sem arcos/janelas ainda). Modele cada painel (capô, portas, para-lamas, teto, porta-malas) como um objeto-plano separado com **Subdivision Surface + Shrinkwrap** sobre a gaiola — os painéis se alinham perfeitamente e os vãos ficam uniformes. A técnica **Guide Mesh** de Chris Plush (CG Masters, *3D Cars — Inside and Out*, 45 h, Blender 3.6–5.1) é a versão industrial disso; seus cursos são estudados, segundo relatos, por designers da Hyundai, Volvo e Ford.
4. **Regras de topologia:** maioria **quads**, loops de aresta espaçados uniformemente; o fluxo de arestas **segue** arcos de roda, linhas de caráter, calombo do capô e molduras das janelas. Use loops de suporte / vincos (não geometria extra) para segurar arestas duras sob o Subdiv. Evite N-gons e triângulos isolados em áreas visíveis — causam pinçamento/artefatos nos reflexos. Concentre polígonos nas áreas de silhueta (arcos, spoiler, espelhos, pneus), economize nos painéis planos; normal maps escondem topologia ruim em áreas planas.
5. **Painéis como objetos separados:** capô, portas, para-choques, para-lamas, teto/colunas, porta-malas, vidro, faróis, grade, espelhos, rodas — exatamente a divisão de módulos do VehicleCraft. Espessura via **Solidify**, destaques de aresta via **Bevel** (ângulo/peso).
6. **Rodas:** pneu = toro/torno com banda de rodagem (array + modificadores), aro = objeto separado com simetria; disco/pinça de freio atrás. Tutoriais de aro/pneu: Chris Plush (aro do Jeep Wrangler; pneu do Corvette Stingray).
7. **Materiais/render:** tinta automotiva Principled BSDF (Metallic 1,0, clearcoat), iluminação HDRI, confira os reflexos em todas as vistas — a tinta expõe qualquer defeito de topologia.
8. **LODs para jogo:** render high-poly 150.000–500.000 tris; pronto para jogo 10.000–50.000 tris conforme LOD/plataforma. Faça bake de normais/AO do high-poly no low-poly; use o Decimate com cuidado (preservar costuras/arestas). Os LOD0–2 do VehicleCraft correspondem a isso.

**Outras ferramentas:** **Maya** (Sub-D, Arnold, padrão de estúdio), **3ds Max** (TurboSmooth, Graphite, Swift Loop; padrão de jogos/VFX), **Rhino + Grasshopper** (NURBS + regras paramétricas — a regeneração de conceito mais rápida a partir de entradas editáveis), **Alias AutoStudio** (sketch → Sub-D → NURBS Classe A, continuidade G2, pentes de curvatura, render VRED — o padrão dos estúdios OEM), **CATIA / Siemens NX** (CAD de engenharia, entrega para manufatura), **Houdini** (§5.3), **Blender Geometry Nodes** (§5.3).

### 5.3 Geração procedural / modular de veículos — o trabalho existente mais próximo

**Houdini — Arjuna Ravikumar, *Building a Procedural Vehicle in Houdini* (2020, ArtStation, partes 1–2):**
https://arjunaravikumar.artstation.com/blog/RGo3/building-a-procedural-vehicle-in-houdini-part-1-body-and-groups e https://arjunaravikumar.artstation.com/blog/AbDz/building-a-procedural-vehicle-in-houdini-part-2-windows-and-mirrors
O write-up de carro procedural mais diretamente reutilizável encontrado. Método: base em caixa (2 divisões em Z para posicionar frente/trás da cabine — sedan vs. caminhão vs. hatchback), wrangles VEX `MoveFrontLine` / `MoveBackLine` para deslizar as linhas da cabine, wrangles de taper/bulge para frente/trás/cintura, `polyExtrude` para a altura da cabine, wrangle de escala do teto; **grupos por índice de primitiva** para cada parte (para-brisa = primitiva nº 16 etc.) para colorir; HDA próprio `ar_knife_0to1` (for-loop + Knife SOP, cortes multiparâmetro 0–1) para qualquer número de janelas; espelhos posicionados a partir da bounding box da janela. Lição para o VehicleCraft: *exponha os parâmetros no nível do HDA desde cedo; mantenha as redes simples (sub-redes CarBody / COLORS); posicione peças dependentes (espelhos) a partir da bbox da peça à qual se prendem, não de coordenadas absolutas.*

**Blender Geometry Nodes para veículos:** conforme encontrado, os tutoriais de Geometry Nodes são majoritariamente de **espalhamento / instanciamento / morphing** (distribuir carros numa rodovia, escalar/transladar instâncias entre duas coleções de carros via Collection Info + Scale/Translate Instances + um Empty controlador), não de geração paramétrica completa de carrocerias — uma lacuna que o VehicleCraft (code-first, GLB) preenche melhor do que grafos de nós. Geometry Nodes continua sendo a ferramenta certa para: instanciamento de rodas, variantes de pintura/acabamento, tráfego/multidões e troca de LOD. (Fontes: reels do Instagram https://www.instagram.com/reel/DZeMtSgI9QQ/ e https://www.instagram.com/reel/DIa4TU2xqYd/ — formato curto, não tutoriais completos.)

**Kits modulares / assets de jogo:** painéis separados + módulos compartilhados (wheel-set, lights, glazing, powertrain, seating — a lista exata do VehicleCraft) é o padrão da indústria; LODs + colisores convex-hull / two-box + posições/raios das rodas para física de veículo por raycast são o contrato de exportação padrão.

### 5.4 Pesquisa acadêmica — shape grammars e carrocerias paramétricas (resumos)

| Artigo / dataset | O que faz | Por que importa para o VehicleCraft |
|---|---|---|
| **Orsborn, Cagan, Pawlicki & Smith (2006)**, "Creating cross-over vehicles: Defining and combining vehicle classes using shape grammars", *AI EDAM* 20 — https://core-varnish-new.prod.aop.cambridge.org/core/journals/ai-edam/article/abs/creating-crossover-vehicles-defining-and-combining-vehicle-classes-using-shape-grammars/7F8DB0DCDEFBDF2D9BD5E8136B6FE0CB | Shape grammar quantifica diferenças entre classes: regras específicas por classe + faixas paramétricas por classe. **23 características** (rodas dianteiras/traseiras, caixas de roda, para-lamas, para-choques, para-brisas, grade, farol, capô, teto, porta-malas, lanterna, soleira, porta, vidros laterais dianteiro/traseiro, maçaneta, solo, beltline), **61 regras de posicionamento + 9 regras gerais de modificação**. Regras construídas sobre o cupê; pickup + SUV forçaram regras novas — definindo as diferenças de classe. Crossover = misturar regras/faixas de duas classes. | **O ancestral acadêmico direto do VehicleCraft.** Use as 23 características como checklist de módulos e a ideia de faixas por classe como o sistema de presets; crossover/blending = misturar as faixas de duas classes. |
| **Orsborn, Cagan & Boatwright (2008)**, "A methodology for creating a statistically derived shape grammar composed of non-obvious shape chunks", *Research in Engineering Design* — https://scholarsmine.mst.edu/mec_aereng_facwork/1310 — DOI: 10.1007/s00163-007-0035-9 | PCA de veículos → regras de shape grammar a partir de relações *estatísticas* de forma, não da intuição do designer; veículos específicos de classe com menos aplicações de regra; designs divergentes incentivados. | Valida derivar as faixas de parâmetros do VehicleCraft de carros reais *medidos* (PCA/clustering da tabela do §3) em vez de palpites ajustados à mão. |
| **McCormack, Cagan & Vogel (2004)**, "Speaking the Buick language: capturing, understanding, and exploring brand identity with shape grammars", *Design Studies* 25(1) (citado em Orsborn 2006) | Shape grammar captura a identidade de *marca* (Buick) — regras para o DNA da marca. | Linguagem de design de marca/era como gramática: o VehicleCraft pode ganhar um conjunto de parâmetros `brandLanguage` (regras de grade + lâmpada + kink) por marca/era. |
| **DrivAerNet++ (Elrefaie et al., MIT/TUM, NeurIPS 2024)** — https://arxiv.org/html/2406.09624v1 (verificado ao vivo) — código/dados: https://github.com/Mohamedelrefaie/DrivAerNet | **8.000 designs de carros diversos**, CFD de alta fidelidade (24 mi de células, ~3 mi de horas de CPU, >39 TB), fastback/notchback/estateback + assoalho detalhado/liso + rodas abertas/fechadas/detalhadas, **26 parâmetros geométricos** (comprimento/largura/altura do teto, ângulos de difusor/rampa/porta-malas, posições de espelho/maçaneta…), malhas + nuvens de pontos + anotações de partes + Cd/Cl + campos de escoamento. Base = modelo DrivAer (TUM), que combina traços do BMW Série 3 + Audi A4. | **O melhor dataset aberto para o VehicleCraft:** 26 parâmetros com limites inferior/superior = faixas de randomização prontas; anotações de partes = rótulos de módulo; Cd por forma = alvo de validação para um estimador de Cd. Nota: só 3 categorias de traseira (fastback/notchback/estateback) — sem SUV/pickup/van. |
| **VehicleSDF (2024)** — https://www.alphaxiv.org/abs/2410.18986 | Modelo generativo DeepSDF (ShapeNet, 374 carros watertight, 55 mil amostras SDF/forma) + MLP substituto que prevê **7 parâmetros a partir do vetor latente** (comprimento, largura, altura, vão livre, entre-eixos, balanços dianteiro/traseiro) + estimativa de Cd; otimizar o latente para atender às especificações. | Mostra o conjunto *mínimo* de parâmetros que define um carro para a engenharia (os mesmos 7 que o VehicleCraft já expõe) e como impor restrições num modelo generativo. |
| **TripOptimizer (Vatani et al., *Physics of Fluids* 2025)** — https://arxiv.org/html/2509.12224v1 | Triplane-VAE + cabeça de previsão de arrasto (R² = 0,93 em designs não vistos, entre fastback/estateback/notchback), descida de gradiente no espaço latente → **até −11,8% de Cd**, validado por CFD independente de alta fidelidade (>150 mi de células), funciona em malhas não-watertight. | Otimização de forma consciente de Cd sem CFD no loop; um futuro modo "otimizar para aerodinâmica" do VehicleCraft. |
| **3DID (2025)** — https://ai.info/paper/3did-direct-3d-inverse-design-for-aerodynamics-with-physics-aware-2512.08987 *(resumo secundário de IA — verificar no arXiv antes de citar como fonte primária)* | VAE física–geometria + difusão guiada por objetivo + refinamento de malha preservando topologia sobre o DrivAerNet++; −13,6% de arrasto simulado vs. melhor baseline, maior escore de novidade. | Design inverso: "me dê um Cd-alvo, gere a forma" — o inverso do gerador forward do VehicleCraft. |
| **MM-TRELLIS (2025)** — https://arxiv.org/html/2606.24301 *(encontrado na busca; não lido por completo)* | Geração 3D multimodal de veículos guiada por nuvem de pontos (LiDAR + imagens → carros 3D) para direção autônoma. | Scan/foto → carro procedural: um possível modo de entrada futuro (fotogrametria → especificação VehicleCraft). |

**Mapeamento shape grammar → código (proposta, derivada de Orsborn):** `ground` → rodas (diâmetro, largura, WB) → caixas de roda (raio do arco = pneu + folga) → para-lamas/para-choques → para-brisa/teto/vidro traseiro (frações de início/fim) → grade/farol/lanterna (estilo da era) → capô/porta-malas → portas/janelas/maçanetas → beltline/soleira. Cada passo é restringido pelas faixas da classe; crossover = interpolar as faixas entre duas classes. Esta ordenação é a ordem de regras do Orsborn, não uma invenção.

## 6. Fontes — organizadas por categoria

### Vídeos / tutoriais no YouTube

- Arijan / Aryan 3D — *How to Model Cars in Blender* — https://www.youtube.com/watch?v=NDPeZ7YZgrc
- Chris Plush (CG Masters) — *Modeling Car Rims in Blender* (Jeep Wrangler) — https://www.blendernation.com/2017/03/04/modeling-car-rims-blender/ — vídeo: https://www.youtube.com/watch?v=TAlzJC2uzIU
- Chris Plush — *Modeling Car Tires in Blender* (Corvette Stingray) — https://www.blendernation.com/2018/08/13/modeling-car-tires-in-blender/ — vídeo: https://www.youtube.com/watch?v=PcIu2hIO4Og
- Chris Plush — *3D Cars: Inside and Out in Blender* (curso de 45 h, técnica Guide Mesh) — https://3dcarsacademy.com/ e https://cgmasters.com/3d-cars-inside-and-out-in-blender/ (URL do curso conforme o resultado de busca — verificar antes de linkar publicamente)
- *Every Car Shape Explained* (resumo no YouTube) — https://videohighlight.com/v/UmoGULPLPOc?mediaType=youtube&language=en&summaryType=default&summaryId=uZ6dwpgvT3yWaVf63Btu&aiFormatted=false
- Reels de Blender Geometry Nodes com carros (Instagram, formato curto) — https://www.instagram.com/reel/DZeMtSgI9QQ/ , https://www.instagram.com/reel/DIa4TU2xqYd/ , https://www.instagram.com/reel/DXZ4J-4jeWJ/

### Fóruns / comunidades

- Blender Artists — *Modeling Advice* (carros low-poly, vincos, blueprints) — https://blenderartists.org/t/modeling-advice/1242211
- Blender Artists — *Is my car model going well??* (BMW M3 2004, crítica de topologia) — https://blenderartists.org/t/is-my-car-model-going-well/637461
- Blender Artists — *Vehicle for game, Polycount questions* (orçamentos de polígonos) — https://blenderartists.org/t/vehicle-for-game-polycount-questions/628246
- Blender Artists — *Modelling Jam 01 — Iconic Movie Car* — https://blenderartists.org/t/modelling-jam-01-iconic-movie-car-join-in/547463?page=15
- Blender Artists — *BlenderCars.com Launched!* (comunidade histórica de carros no Blender) — https://blenderartists.org/t/blendercars-com-launched/461458
- Polycount — wiki Subdivision Surface Modeling (ligada dos tópicos do Blender Artists; URL conforme citada lá: http://wiki.polycount.com/wiki/Subdivision_Surface_Modeling — verificar ao vivo antes de usar, o Polycount migrou)
- r/blender, r/3Dmodeling, r/cardesign — *não verificados diretamente nesta rodada*; nomeados no escopo, sem URLs de tópicos específicos coletadas — ver "Não foi possível verificar".
- Fóruns de design automotivo: Car Body Design (carbodydesign.com, downloads de modelos 3D mencionados no tópico do BlenderCars) — nenhum URL direto verificado nesta rodada.

### Páginas de design / press kits de montadoras

- **Não verificadas diretamente nesta rodada.** Nenhum site de montadora foi aberto. Pontos de partida conhecidos para verificar numa rodada seguinte (não citar como verificados): BMW Group Design, Mercedes-Benz Design, design da Audi, design da Porsche, design Hyundai/Kia/Genesis, design Toyota/Lexus, design BYD — buscar no site de imprensa de cada marca os PDFs de dimensões/especificações por modelo; esses PDFs são a fonte autoritativa para as âncoras do §3.2.

### Artigos acadêmicos / datasets

- Orsborn et al. 2006 (AI EDAM, shape grammars de crossover) — https://core-varnish-new.prod.aop.cambridge.org/core/journals/ai-edam/article/abs/creating-crossover-vehicles-defining-and-combining-vehicle-classes-using-shape-grammars/7F8DB0DCDEFBDF2D9BD5E8136B6FE0CB
- Orsborn et al. 2008 (shape grammar por PCA) — https://scholarsmine.mst.edu/mec_aereng_facwork/1310
- DrivAerNet++ (NeurIPS 2024) — https://arxiv.org/html/2406.09624v1 — dados/código: https://github.com/Mohamedelrefaie/DrivAerNet — Hugging Face: https://huggingface.co/datasets/MoElrefaie/DrivAerNet
- VehicleSDF (2024) — https://www.alphaxiv.org/abs/2410.18986
- TripOptimizer (2025) — https://arxiv.org/html/2509.12224v1 — página do projeto: https://mohamedelrefaie.github.io/papers/tripoptimizer.html
- 3DID (2025, resumo secundário) — https://ai.info/paper/3did-direct-3d-inverse-design-for-aerodynamics-with-physics-aware-2512.08987
- MM-TRELLIS (2025) — https://arxiv.org/html/2606.24301

### Bibliotecas de blueprints / bancos de dimensões

- The Blueprints — https://www.the-blueprints.com/ (índice de dimensões: https://www.the-blueprints.com/blueprints/cars/variouscars/page/6/dimensions/)
- Car Blueprints — https://carblueprints.info/ (ex.: Toyota: https://carblueprints.info/eng/marks/toyota ; BMW: https://carblueprints.info/eng/marks/bmw)
- DrawingDatabase — https://drawingdatabase.com (listado em listas de recursos da comunidade — não verificado diretamente)
- auto-data.net (tabelas de dimensões + Cd por modelo) — https://www.auto-data.net/
- GB Vehicle Leasing — guia de tamanhos e dimensões de carros — https://www.gbvehicleleasing.co.uk/news/car-size-and-dimensions-guide

### Sites de referência / explicativos (usados para os fatos acima)

- Wikipedia: Car body style — https://en.wikipedia.org/wiki/Car_body_style (verificado ao vivo) · Kei car — https://en.wikipedia.org/wiki/Kei_car · Supercar — https://en.wikipedia.org/wiki/Supercar · Hidden headlamp — https://en.wikipedia.org/wiki/Hidden_headlamp · Grille — https://en.wikipedia.org/wiki/Grille_(motor_vehicle) · Powertrain layout — https://en.wikipedia.org/wiki/Car_layout · List of automobile drag coefficients — https://en.wikipedia.org/wiki/List_of_automobile_drag_coefficients
- Proporções — https://www.thegracefulapex.com/essays/perfect-proportions (verificado ao vivo) · https://eathealthy365.com/defining-the-car-side-profile-in-automotive-art/ · https://www.skillsdirectory.com/skills/developerz-ai-automotive-designer
- Chassi/plataformas — https://carsapexdrive.com/mechanics/chassis · https://skill-lync.com/blogs/exploring-different-types-of-vehicle-chassis · https://www.autonews.com/manufacturing/look-body-frame-unibody-and-skateboard-chassis/ · https://www.motorgrail.com/features/shared-platforms-mqb-mlb-and-tnga/ · https://www.engineermd.com/2026/07/how-modular-platforms-are.html
- Faróis/iluminação — https://porscheophile.com/light-it-up-the-evolution-of-automotive-lighting-as-a-design-element/ · https://www.unfoldback.com/2026/08/history-of-car-headlights.html · https://importsbyrigi.com/from-candles-to-code-the-wild-evolution-of-car-headlights/ · https://www.engadget.com/adaptive-high-definition-headlights-nhtsa-regulations-testing-150034439.html · https://www.motorgrail.com/features/pop-up-headlights-explained/
- Grades/detalhes de design — https://whipjury.com/blog/why-are-car-grilles-getting-bigger · https://eduardobenzdesign.com/en/les-7-details-de-design-automobile-les-plus-copies-que-vous-naviez-jamais-remarques/
- História do design — https://www.carsurfer.com/auto-magazine/2026/09/05/how-car-design-changed-a-century-of-iconic-automotive-styles/ · https://www.britannica.com/technology/automobile/V-8s-and-chrome-in-America · https://www.carthrottle.com/comment/5128420
- SUV/muscle/Brasil/Coreia — https://www.hemmings.com/stories/uncovering-the-worlds-first-ever-suv-a-history-of-innovation/ · https://en.handwerksblatt.de/mobility/a-brief-history-of-SUVs · https://www.cargurus.com/research/articles/muscle-cars-throughout-history · https://www.motorbiscuit.com/brazils-top-20-cars-that-left-their-mark-on-automotive-history/ · https://autopapo.com/en/noticia/the-10-most-innovative-cars-in-brazil/ · https://www.autoblog.com/news/hyundai-kia-genesis-design-individuality
- Modelagem — https://www.styleframe.ai/blog/how-to-model-cars-in-blender · https://88cars3d.com/2025/12/04/the-ultimate-guide-to-creating-production-ready-3d-car-models-13/ · https://88cars3d.com/2025/11/21/the-foundation-mastering-automotive-3d-modeling-topology/ · https://88cars3d.com/2026/03/31/understanding-cad-data-and-its-challenges-2/ · https://eathealthy365.com/a-realistic-car-modeling-in-blender-guide/
- Houdini procedural — https://arjunaravikumar.artstation.com/blog/RGo3/building-a-procedural-vehicle-in-houdini-part-1-body-and-groups · https://arjunaravikumar.artstation.com/blog/AbDz/building-a-procedural-vehicle-in-houdini-part-2-windows-and-mirrors
- Suspensão — https://www.goldsboroautoexchange.net/articles/car-suspension-types-explained-performance-handling-and-ride-quality/ · https://www.ohlins.com/en-it/service-and-support/knowledge-hub/what-is-car-suspension
- Pneus/rodas — https://dayaround.com/calculator/tire-size · https://www.autoexpertsource.com/rsp/tire-sizes-and-cost-guide/?cmpid=8d3k9v1nbk
- O próprio VehicleCraft — https://github.com/raillen/vehiclecraft (verificado ao vivo em 2026-12-04)

### Mídias sociais / canais (encontrados, verificação limitada)

- Reels de Geometry Nodes com carros no Instagram (acima, §6 Vídeos). Nenhuma lista dedicada de canais de design automotivo no Instagram/X/YouTube foi verificada nesta rodada — o pedido de mídias sociais está apenas parcialmente coberto; os canais mais fortes encontrados são os criadores de YouTube acima (Arijan/Aryan 3D, Chris Plush/CG Masters) e o ArtStation (Arjuna Ravikumar).

---

## Não foi possível verificar / perguntas em aberto

1. **Press kits / páginas de design de montadoras:** nenhum site de montadora foi aberto; as âncoras dimensionais por modelo do §3.2 vêm do auto-data.net/guias de segmento, não de PDFs de montadora. Uma rodada seguinte deveria puxar 2–3 fichas de press kit por família implementada (ex.: VW Golf, Toyota Camry, RAV4, Hilux) e conferir as faixas do §3.2 contra elas.
2. **Ângulos de coluna / alturas de beltline / razões de DLO:** nenhuma tabela numérica publicada de ângulos A/B/C ou altura de beltline por tipo foi encontrada. O §3.3 traz apenas faixas de design — meça em blueprints (the-blueprints.com) antes de fixar no código.
3. **r/blender, r/3Dmodeling, r/cardesign, Car Body Design, contas sociais específicas:** nomeados no escopo, mas nenhum URL de tópico/conta foi verificado nesta rodada; não os cite como fontes ainda.
4. **Artigo 3DID:** apenas um resumo secundário de IA foi lido (https://ai.info/paper/3did-direct-3d-inverse-design-for-aerodynamics-with-physics-aware-2512.08987) — verificar no arXiv antes de citar o −13,6% como fonte primária.
5. **DrawingDatabase, wiki do Polycount, URL do curso CG Masters:** mencionados/ligados em fontes secundárias; não abertos ao vivo — verificar antes de linkar publicamente.
6. **Alegações de "primeiro" que as fontes disputam:** primeiro SUV (Suburban 1935 vs. Willys 1946 vs. Wagoneer 1963 vs. Range Rover 1970), primeiro muscle car (Rocket 88 1949 vs. Rambler Rebel 1957 vs. GTO 1964), primeiro hatchback (Renault 4 1961 vs. Renault 16 1965), primeiro supercar (anúncio Ensign 6 1920 vs. Miura 1966). Este dossiê usa a data *amplamente creditada* e registra a disputa; não apresente nenhuma delas como fato encerrado em textos de interface.
7. **As faixas de dimensões são compiladas, não medidas:** as faixas do §3.2 sintetizam guias de segmento + exemplos por modelo; um carro real específico pode cair fora da faixa (ex.: Astra wagon 4.515 mm vs. a banda wagon de 4.700–5.000 mm em leituras de segmento D). Presets devem ser semeados pelas âncoras por modelo; faixas servem só como limites de randomização.
8. **VehicleCraft vs. gerador CRT:** os resultados de busca retornam com destaque um projeto diferente (CRT/vehicle-generator, three.js, 13 estilos incluindo `kei`/`buggy`/`truck`, 13 mods). Ele **não** é o raillen/vehiclecraft. Não misture as listas de recursos dos dois.

## Fontes

Lista completa com status de verificação no §6 acima.

**Verificadas ao vivo em 2026-12-04:**
- https://github.com/raillen/vehiclecraft
- https://en.wikipedia.org/wiki/Car_body_style
- https://www.thegracefulapex.com/essays/perfect-proportions
- https://arxiv.org/html/2406.09624v1

**Todos os demais URLs: índice (resultados de busca lidos em 2026-12-04).**

---

## Apêndice A — Auditoria aprofundada do código (2026-12-04, somente leitura)

**Snapshot:** HEAD `bd1a4459` (2026-12-04T14:06:10Z). Método: leitura direta + contagem por script. Nada foi alterado no repo; `npm test`, build e render WebGL **não** foram executados.

**Veredito.** O projeto é muito melhor arquitetado do que o dossiê fazia parecer: composição em 3 camadas com contratos verificados em teste, layout dimensional puro, loft de estações com painéis recortados da mesma superfície, randomização por arquétipo com sub-seeds isoladas, validação semântica e export GLB com round-trip. O gargalo não é falta de sistema paramétrico — é **resolução da gramática**: carroceria controlada por ~10 números + tabelas hard-coded, faróis sem gramática própria de proporção, e ausência de Cd/aero, chassi/tração, pilar B/C, DLO, offset de roda e H-point.

**Stack verificado:** 17.412 linhas de TS em `src/` · 54 `it()` em 6 arquivos de teste · 27 comandos headless · LOD0/1/2 = 36.000/18.000/9.000 triângulos · 3 estilos implementados (realistic-pbr, stylized-hq, retro-ps1) · só `ground.car` implementada das 14 famílias documentadas.

**Deriva de documentação (achado nº 1):** README diz 68 parâmetros/14 presets; ROADMAP e ficha dizem 72 (34 próprios)/18 presets; **o código tem 72 parâmetros (base 12 + car 33 + módulos 27) e 19 presets**. Corrigir README e ficha; idealmente gerar os números do código.

**Gargalos (G1–G10):** G1 perfil lateral é parábola + tabela de ângulos, não curva desenhável · G2 farol herda tamanho da fáscia (`computeFascia`: altura 75–155 mm, largura máx. 0,40 m) · G3 sem pilar B/C nem DLO parametrizados (literais em `body.ts`) · G4 roda sem offset ET nem stagger (ET embutido em `rimDepth`) · G5 sem `frameType`/`drivetrainLayout` (já propostos em `ground.car-bodies.md §5`, nunca implementados) · G6 sem Cd · G7 interior sem H-point (banco ~0,26 m abaixo do H-point real de um sedã; sem validação de headroom/legroom) · G8 normais suavizadas limitam o Classe A (ADR-08) · G9 sem colisor/física · G10 PS1 incompleto (sem vertex snapping nem UV afim) e pose fora da receita JSON.

**Cruzamentos:** Orsborn 23 características = 7 ✅ · 13 ◐ · 1 ❌ (colunas) · 2 derivadas — o gap é granularidade, não cobertura; crossover de verdade = interpolar ranges de duas classes. DrivAerNet++ 26 parâmetros (deltas sobre o baseline DrivAer) = 5 ✅ · 9 ◐ · 12 ❌ — os 12 ausentes são detalhes de ±mm/±° baratos de adicionar com default 0.

**Presets validados (fórmula ISO):** Uno WB/L 64,7% (real 64,0%) · Golf 61,7% (real 61,6%) · RX-7 57,5% (real 56,7%) — presets bem ancorados; o problema é o **arquétipo hatch 62–67%**, que exclui Golf e RX-7 do sorteio. SUV urbano H/Ø 2,32 confirma que a banda crossover do dossiê estava errada.

**Divergências decididas:** D1 pilar A 25–35° é **da horizontal** (55–65° da vertical) — código certo, dossiê corrigido · D2 WB/L por segmento (sedã/GT 57–62%, hatch 60–67%, SUV 58–63%, picape 56–62%, esportivo 54–60%) · D3 H/Ø crossover 2,2–2,5× (2,6–3,0 só off-road alto/van) · D4 altura de farol resolvida na Fase 2 (ECE/FMVSS) · D5 placa Mercosul 400×130 mm a confirmar em fonte oficial · D6 68→72 corrigido.

**Roteiro:** P0-1 perfil lateral por spline (pontos da Fase 2 §1) · P0-2 validador de proporções como warnings + teste de proporção (fazer antes do P0-1) · P0-3 corrigir docs e arquétipo hatch (0,58–0,67) · P0-4 seis parâmetros de detalhe DrivAerNet++ com default 0 (exige bump de `CAR_GENERATOR_VERSION` e migração de receitas) · P1-1 gramática de farol (lights v3) · P1-2 gramática de aro (ET + stagger) · P1-3 estimador de Cd derivado com incerteza ±0,02–0,03 · P1-4 H-point + ergonomia · P1-5 colisores + `asset.metrics` · P2: `frameType`/`drivetrainLayout`, novos `bodyStyle` (minivan, roadster, kei-tall) + `deckStyle`/`cabType`/`bedLength`, vigia com furo exato, PS1 completo, regressão visual, randomização OLH.

**Notas por subsistema:** Contratos A · Layout A− · Determinismo A · Loft B+ · Rodas B+ · Testes B+ · Faróis B · Vidros B · Materiais B · LOD B · Proceduralidade B · Docs B− · Interior C+.

---

## Apêndice B — Fase 2: curvas, faróis, rodas, interior e materiais (2026-12-04)

**Convenção:** ✅ verificado na fonte · ⚠️ **faixa de projeto** (sem número exato na fonte; não usar como fato) · 🔢 calculado. Coordenadas do perfil: x = % do comprimento da frente, y = % da altura do solo. Ângulos sempre com convenção declarada.

> **Aviso central:** não existe tabela publicada de pontos de controle de teto/capô/beltline em % do comprimento, nem de ângulos de pilar B/C por tipo × era, nem de subida da beltline em mm por era. As tabelas ⚠️ devem ser calibradas medindo 1 blueprint por tipo antes de virarem default.

### B.1 Perfil lateral

Âncoras 🔢: E46 M3 — eixo diant. 17,2%, tras. 78,0%, WB/L 60,8% · Model Y — 18,6% / 78,9% / 60,3% · GR Yaris — 20,8% / 84,9% / 64,1% · Golf Sportsvan — 17,9% / 80,7% / 62,8% · Hilux DC — 18,8% / 76,6% / 57,9%.

Pontos de controle ⚠️ (x em % de L, y em % de H) — nariz y: sedan/wagon 55–62, hatch 58–65, SUV/pickup 62–72, coupé/fastback 52–58 · cowl x: sedan 32–38, hatch 26–30, wagon 30–35, SUV 28–34, pickup 26–32, coupé/fastback 33–40 · cowl y: sedan/wagon 68–75, hatch 70–78, SUV/pickup 72–80, coupé/fastback 68–74 · teto máx. x: sedan 48–55, hatch 45–52, wagon 50–60, SUV 45–55, pickup 38–45 (fim da cabine; caçamba a 62–68% H até 100%), coupé 45–50, fastback 42–48 · fim do teto x: sedan 68–73, hatch 88–93, wagon 92–96, SUV 90–95, pickup 55–60, coupé 70–78, fastback 78–85 · beltline dianteira y: sedan/wagon 60–66, hatch 58–65, SUV/pickup 64–70, coupé/fastback 58–64. Extração de blueprint: `x% = px/px_comprimento`; `y% = 1 − py/py_altura`.

Rake do para-brisa ✅ (da vertical): fim 1940–50: 20–35° · 1960–70: 35–45° · 1980: 45–55° · 1990–2010: 55–65° · 2020: 60–70°. Pontuais ✅: Prius 2023 = 21,6° da horizontal = 68,4° da vertical · Camaro/Firebird 1982–92 = 62° da vertical · patente WO2023197876A1 = 25–35° da horizontal = 55–65° da vertical. Pilares B/C ⚠️: B quase vertical (0–8°; coupé/fastback 5–15°); C (da horizontal): sedan 35–50°, hatch 55–75°, wagon 70–85°, SUV 65–85°, coupé 25–40°, fastback 30–35°. Ação no código: revisar `REAR_ANGLES.sedan.sloped` 66° → ~58° (da vertical) e documentar a convenção.

Beltline/DLO: anos 80–90 beltline baixa e vidro amplo; subida pós-2000 por segurança e estética ✅ (qualitativo). Beltline/H derivado: esportivo 58–65%, sedan atual 62–68%, sedan 80–90 52–60%, hatch/wagon 60–67%, SUV 67–72%, pickup 65–72%, fastback 58–65%. Subida frente→trás ⚠️: 0–120 mm por tipo (sedan atual 50–100). DLO: esportivos 35–42% ✅ · Revuelto 30% vidro · Model Y <35% · ~50/50 = visual "estático" (S-Cargo, Multipla). Código: `beltLineRatio` ✅ cobre as faixas; `beltRise` moderno (54 mm) no limite inferior — considerar ~70 mm e virar parâmetro `car.beltRiseMm`.

Arco: folga radial mínima ✅ EU ≥10 mm, JP/EUA ≥5 mm · gap de fábrica ✅ 25–76 mm · C7 medido 38/51 mm · por classe ⚠️ esportivo 20–30, sedan 30–45, SUV/picape 40–60+. Código: 32 mm fixos → parâmetro por classe (0,020–0,030 / 0,030–0,045 / 0,040–0,060).

### B.2 Faróis

Âncora ✅ (manual Hyundai): centro do baixo/alto a 626 mm, 1.212 mm entre centros. Geometria por era: sealed-beam redondo Ø 178 mm (7") ✅ · quádruplo Ø 146 mm (5¾") ✅ · retangular 200/165 mm ✅ (altura não verificada) · composto 1984+ (centro 600–700 mm sedã, 700–900 SUV) · projetor anos 90 (caixa ⚠️ 2,5–3,5:1) · LED fino: altura óptica até **10 mm** ✅ · light bar: largura ≈ frente toda ⚠️ altura 15–30 mm. Código hoje: 75–155 mm × até 0,40 m — incompatível com slim-LED e light bar → defaults por era no lights v3 (P1-1).

DRL ✅: BMW dois anéis · Audi faixa inferior (R8: 12 LEDs/lado) · Mercedes eyebrow (C=1, E=2, S=3; hoje motivo estrela) · Porsche 4 pontos · Hyundai Seamless Horizon / Genesis Two Lines · Volvo Thor's Hammer ⚠️ não verificado. Faltam no código: `eyebrow`, `four-point`, `light-bar` (implementar a forma, não a marca).

Altura legal ✅: ECE R48 — baixo 500–1.200 mm, neblina 250–800, DRL 250–1.500, traseira/freio 350–1.500, CHMSL ≥850 · FMVSS 108 — faróis 559–1.372 mm, traseira/freio 381–1.829 mm. → warning `CAR_HEADLAMP_HEIGHT` fora de 0,55–1,20 m (info). Fotometria: baixo 30–60 m com cutoff assimétrico, alto 100–250+ m, mira 1,0–1,5% para baixo.

Lanternas: tailfins 1950s → Mustang 3 barras → barra total nos 1980s (Sable) → Altezza nos 1990s → light bar total nos 2020s. Dimensões ⚠️ 250–450 × 80–180 mm por unidade; código limita a 200 mm/lado → `lights.taillampWidthFrac` (P1-1).

### B.3 Rodas

Aros ✅: aço+calota (0 raios) · wire 40–72 · 5 raios (muscle/Fuchs) · **8 raios Minilite — falta no código** · multi 10–20 · split 5×2 · mesh BBS · turbofan · deep-dish. ET ✅: FWD +35…+55 · RWD esportivo +15…+40 · AWD/SUV +30…+55 · picape +18…+44 · off-road 0…−40 · deep-dish 0…−44 → `wheels.offsetEtMm` (P1-2), default por classe; warning a ±8 mm do OEM da classe. Fitments 🔢: 185/65R15 Ø 621,5 · 205/55R16 Ø 631,9 · 225/45R17 Ø 634,3 · 265/65R17 Ø 776,3 · 275/65R18 Ø 814,7 mm. PCD ✅: 5×114,3 o mais comum; picape 6×139,7 / 6×135; BMW 5×120; Porsche 5×130. Discos ✅: 240–280 compacto → 380–430 HD; regra ⚠️ disco ≈ 55–70% do Ø do aro — **o código usa 82%, acima da faixa** → reduzir para ~0,68 e verificar visualmente. Whitewall ✅: 102–127 mm (20s–30s) → 19–25 mm (1962+).

### B.4 Interior e materiais

H-point ao solo (H5) ✅ — medianas Car and Driver, 461 veículos: esportivo 414 · compacto 516 · médio 528 · wagon 541 · subcompacto 579 · SUV subcompacto 653 · SUV compacto 699 · minivan 757 · SUV médio 760 · picape média 846 · SUV grande 909 · picape grande 942 · HD 1.049 · van grande 1.214 mm. H30 (SAE J1100): Classe A 127–405 mm, Classe B 405–530 mm. Regra ⚠️: H5 alvo esportivo 380–450, sedan/hatch 500–580, SUV 650–780, picape/van 850–1.050 mm → `seating.hPointHeightMm` + warnings de headroom/legroom (P1-4). Eyellipse SAE J941: 198 × 86 mm; volante 340–360 mm (prática); legroom diant. 1.016–1.067 mm, tras. 914–991 mm; headroom ~1.016 mm; bancos bucket 457–559 × 457–610 mm — o código está dentro das faixas de tamanho ✅; falta a altura (H-point).

PBR: convenções — camadas (base metallic 0 + clearcoat 1) vs. camada única (ForMatter, metallic 0,40). Sólido: roughness base 0,05, clearcoat 0,95–1,0 / rough. 0,03–0,08 ✅ · metálica: flakes ~1,0, base 0,05–0,15 · cromo: 1,0 / 0,01–0,05 · fosca ⚠️ 0,50–0,80 sem clearcoat · vidro: IOR 1,52, roughness 0,0–0,05 · pneu: 0,80–0,95, cinza-escuro (não preto puro) · couro: 0,64 medido. Código: sólida 0,32/0/1 e metálica 0,28/0,55/1 — o 0,55 é a aproximação de camada única; revisar com render lado a lado e documentar a convenção. PS1 checklist: texturas 32–256 px, RGB555, CLUT 4/8-bit, dither 4×4, nearest, UV afim, vertex snapping, 320×240, sem mapas PBR — faltam snapping e UV afim no código. Desgaste: ferrugem → metallic 0, roughness ~0,92, cor (0,45; 0,22; 0,08) ✅ fórmula de blend; preset `abandonado` (0,85/0,8/0,75) coerente com a escala ⚠️.

### B.5 Lacunas da Fase 2

Sem tabela publicada: pontos de controle por tipo, ângulos B/C, subida da beltline em mm, largura do vidro lateral vs. cabine. Não verificados: altura do sealed-beam retangular, Ø da lente de projetor, dimensões de lanterna por modelo, gap de SUV de fábrica, DRL Volvo/Kia, altura do olho sobre o H-point, PBR exato de pearl/matte/satin/chameleon, bancos por classe. Herdadas: press kits de montadora e threads de Reddit/Car Body Design seguem sem verificar.

---

## Apêndice C — Fase 3: calibração por blueprint (2026-12-04)

**Convenção:** ✅ verificado na fonte · 🔢 calculado a partir de valores ✅ · ⚠️ faixa de projeto (não usar como fato). Ângulos: pilar A/para-brisa a partir da **vertical**; pilar C/vidro traseiro a partir da **horizontal**. Perfil: x% = distância da dianteira em % de L; y% = altura do solo em % de H. Snapshot do repo: HEAD `bd1a4459` (72 parâmetros / 19 presets). Pesquisa somente leitura.

**Resumo:** 28 carros-âncora com C×L×A e WB ✅, 13 com balanços ✅. Correção à Fase 2: o fim do teto da picape **não é 55–60%** — é **~71%** 🔢 (Hilux 71,4%, F-150 71,0%, de L − caçamba interna); ápice do teto da picape 48–55% ⚠️. Banda única WB/L 58–63% aposentada → bandas por segmento (abaixo). H/Ø de crossover real: **2,28–2,40** (não 2,6–3,0). Presets: 4 excelentes (Uno, Golf, GR Yaris, ID.3), 3 com divergência de altura (tuner-rx7 +12,2%, conversivel-roadster +11,7% vs. MX-5, formula-1 +43%), pioneiro-1900 com WB/L 9,9 pp abaixo do Model T. Não calibrado: pilares B/C, pontos de controle sem medição direta de blueprint (vetores pagos), beltline em mm, DLO% medido.

### C.1 Âncoras reais (C × L × A mm ✅ · WB mm ✅ · derivados 🔢)

| Âncora | C×L×A | WB | WB/L | Pneu OEM | Ø | H/Ø |
|---|---|---|---|---|---|---|
| Suzuki Wagon R (kei) | 3395×1475×1650 | 2460 | **72,5%** | 155/65R14 | 557 | **2,96** |
| Renault Kwid (city) | 3679×1579×1478 | 2422 | **65,8%** | 165/70R14 | 587 | **2,52** |
| Fiat Uno 1989 | 3689×1562×1405 | 2362 | **64,0%** | 155/70R13 | 547 | **2,57** |
| VW Polo VI | 4074×1751×1451 | 2552 | **62,6%** | 185/65R15 | 622 | **2,33** |
| VW Golf Mk8 | 4284×1789×1456 | 2636 | **61,5%** | 205/55R16 | 632 | **2,30** |
| Toyota GR Yaris | 3995×1805×1455 | 2560 | **64,1%** | 225/40R18 | 637 | **2,28** |
| VW Golf Sportsvan | 4251×1807×1578 | 2670 | **62,8%** | 205/55R16 | 632 | **2,50** |
| Mazda RX-7 FD | 4280×1760×1230 | 2425 | **56,7%** | 225/50R16 | 631 | **1,95** |
| Mazda MX-5 ND | 3915×1735×1235 | 2310 | **59,0%** | 205/45R17 | 616 | **2,00** |
| Porsche 911 (992) | 4519×1852×1300 | 2450 | **54,2%** | 235/40R19 diant. | 671 | **1,94** |
| BMW M4 G82 | 4794×1887×1393 | 2857 | **59,6%** | 275/40R18 diant. | 677 | **2,06** |
| Toyota Corolla E210 | 4630×1780×1435 | 2700 | **58,3%** | 205/55R16 | 632 | **2,27** |
| BMW Série 3 G20 | 4713×1827×1440 | 2851 | **60,5%** | 225/45R18 diant. | 660 | **2,18** |
| Mercedes Classe E W214 | 4949×1880×1468 | 2961 | **59,8%** | 225/55R17 | 679 | **2,16** |
| Audi A5 Sportback | 4733×1843×1386 | 2824 | **59,7%** | 245/40R18 | 653 | **2,12** |
| Mercedes CLS C257 | 4988×1890×1435 | 2939 | **58,9%** | 245/45R18 | 678 | **2,12** |
| VW Golf Variant Mk8 | 4633×1789×1498 | 2669 | **57,6%** | 205/55R16 | 632 | **2,37** |
| Toyota Corolla Cross | 4460×1825×1620 | 2640 | **59,2%** | 215/60R17 | 690 | **2,35** |
| Toyota RAV4 V | 4600×1855×1685 | 2690 | **58,5%** | 225/65R17 | 724 | **2,33** |
| Tesla Model Y | 4790×1924×1624 | 2890 | **60,3%** | 255/45R19 | 712 | **2,28** |
| Chevrolet Tahoe 2024 | 5352×2057×1925 | 3071 | **57,4%** | 275/60R20 | 838 | **2,30** |
| VW ID.3 | 4261×1778×1568 | 2765 | **64,9%** | 215/55R18 | 694 | **2,26** |
| Fiat Strada 2009–20 | 4409×1664×1564 | 2718 | **61,6%** | 175/70R14 | 601 | **2,60** |
| Toyota Hilux DC VIII | 5330×1855×1815 | 3085 | **57,9%** | 265/65R17 | 776 | **2,34** |
| Ford F-150 SuperCrew | 5885×2029×1920 | 3693 | **62,8%** | 275/65R18 | 815 | **2,36** |
| Toyota Sienna 2024 | 5175×1995×1770 | 3060 | **59,1%** | 235/65R17 | 737 | **2,40** |
| Fórmula 1 2024 | 5630×2000×950 | 3600 | **63,9%** | slick Ø 720 | 720 | **1,32** |
| Ford Model T 1908 | 3404×1676×1860 | 2540 | **74,6%** | 30×3,5 pol | 762 | **2,44** |

Divergências de fontes: Golf Variant WB 2669 (auto-data) vs. 2680 mm (VW) → 57,6% vs. 57,9% · ID.3 WB 2765 vs. 2770 · Uno H 1405 vs. 1420 · F-150 balanços 955–960/1234–1247. Âncora alternativa do roadster: Boxster 986 (4315×1780×1290, WB 2415, 56,0%, 2,03).

### C.2 Eixos e pontos de controle

Eixos 🔢 (balanços ✅): hatch D 17,9–20,8% / T 80,7–84,9% · sedan 17,0–20,2 / 77,0–78,5 · wagon 17–20 / 77–79 ⚠️ · SUV 20,1–21,4 / 78,6–80,6 · pickup 16,2–18,8 / 76,6–79,0 · coupé 17,9 / 77,5 (n=1) · fastback 17,8–18,6 / 76,7–78,2. Padrões: hatch tem o balanço traseiro mais curto (15–19% de L); sedan/fastback/coupé/pickup têm balanço traseiro longo (21–23%); SUV tem o eixo dianteiro mais avançado; picape grande, o mais recuado (16,2%).

Pontos de controle (x/y em %; só eixos e o fim do teto da picape são 🔢, o resto é ⚠️): nariz y — hatch 58–64, sedan/wagon 55–62, SUV 60–68, pickup 60–67, coupé 52–58, fastback 54–60 · cowl x — hatch 26–31, sedan 30–36, wagon 30–35, SUV 28–34, pickup 30–36, coupé 30–36, fastback 31–37 · cowl y — hatch 62–68, sedan/wagon/pickup 60–66, SUV 58–65, coupé/fastback 58–64 · ápice do teto x — hatch 42–50, sedan 45–52, wagon/SUV 45–55, pickup **48–55**, coupé 44–50, fastback 48–55 · fim do teto x — hatch 78–88, sedan 62–70, wagon 92–96, SUV 88–95, pickup **70–72 🔢**, coupé 62–68, fastback 70–76 · fim da beltline x — 90–99 conforme o tipo · beltline dianteira y — hatch/sedan/wagon 58–65, SUV 64–70, pickup 63–68, coupé 62–68, fastback 62–67 (🔢 de ⚠️ via DLO).

Pilar A (da vertical): código certo na convenção; ajustes de borda sugeridos — eighties 45–55°, nineties 55–65°, modern 60–70°. Pilar B: **sem tabela publicada**; estimativa ⚠️ 5–15° da vertical. Pilar C (da horizontal) ⚠️: sedan 35–50°, hatch 55–75°, wagon 70–85°, SUV 65–85°, coupé 25–40°, pickup (parede) ~85–90°; fastback **30–35° ✅** (CLS). Inconsistência no código: `REAR_ANGLES.sedan.sloped` = 66° da vertical = 24° da horizontal — descreve fastback extremo, não sedan. Subida da beltline: **sem fonte publicada** (⚠️ sedan 0–60 mm, SUV 40–100, pickup 50–120). DLO ⚠️: hatch/sedan/wagon 35–42%, SUV 30–36%, pickup 32–37%, coupé 32–38%, fastback 33–38%, kei/city 40–48%.

### C.3 Bandas WB/L e H/Ø por segmento (substituem as bandas únicas)

| Segmento | WB/L | H/Ø | n |
|---|---|---|---|
| kei | 70–74% | 2,9–3,0 | 1 |
| city / A | 64–67% | 2,5–2,6 | 1 |
| hatch compacto / B | 61–65% | 2,3–2,6 | 3 |
| hatch médio / C | 61–63% | 2,3–2,5 | 2 |
| EV hatch | 64–66% | 2,2–2,3 | 1 |
| hot hatch | 63–65% | 2,2–2,3 | 1 |
| sedan compacto | 58–60% | 2,2–2,3 | 1 |
| sedan médio | 59–61% | 2,1–2,2 | 1 |
| sedan grande | 59–61% | 2,1–2,2 | 1 |
| coupé / esportivo | 54–60% | 1,9–2,1 | 3 |
| roadster | 56–60% | 2,0–2,1 | 2 |
| fastback | 58–60% | 2,1–2,2 | 2 |
| wagon | 57–59% | 2,3–2,4 | 1 |
| SUV compacto | 58–61% | 2,3–2,4 | 2 |
| SUV médio | 58–60% | 2,3–2,4 | 1 |
| SUV grande | 57–59% | 2,3–2,4 | 1 |
| pickup compacta | 61–63% | 2,5–2,6 | 1 |
| pickup média | 57–60% | 2,3–2,4 | 1 |
| pickup grande | 62–64% | 2,3–2,4 | 1 |
| van / MPV | 58–61% | 2,4–2,5 | 1 |
| monoposto F1 | 63–64% | 1,3–1,4 | 1 |
| pioneiro 1900 | 74–75% | 2,4–2,5 | 1 |

Leitura: WB/L vai de 54% (911) a 75% (Model T) — a banda antiga excluía 8 das 28 âncoras. H/Ø é quase constante em modernos (2,1–2,4; 19 de 28 âncoras entre 2,16 e 2,44). Pickup não tem banda única (cabine/caçamba movem o WB/L).

### C.4 Presets vs. âncoras (Δ 🔢)

Excelentes: popular-classico/Uno (+0,7 pp, +0,03) · compacto-moderno/Golf (+0,2 pp, +0,02) · hot-hatch/GR Yaris (−0,4 pp, −0,05). Divergências: tuner-rx7 (ΔA +12,2%, ΔH/Ø +0,31 — baixar A para ~1,30 m ou trocar a âncora) · conversivel-roadster (ΔC +10,4%, ΔA +11,7% vs. MX-5 — declarar o Boxster 986) · eletrico-urbano (C/WB −6 a −7% vs. ID.3) · picape-cabine-dupla (ΔWB/L +1,9 pp, C −230 mm vs. Hilux) · picape-trabalho (vão livre 0,20 vs. 0,165 m da Strada) · formula-1 (ΔA +43,2%, H/Ø +0,97 — estilização, não monoposto em escala; documentar, não “corrigir”) · pioneiro-1900 (ΔWB/L −9,9 pp, ΔA −18,3% vs. Model T; era `eighties` é anacronismo — era própria com rake 20–35° da vertical). base: H/Ø 2,50 é alto para “neutro” moderno (pneu default 175/65R14).

### C.5 Correções aos arquétipos (`archetypes.ts`)

hatch WB/L 0,62–0,67 → **0,61–0,65** · SUV WB/L piso 0,58 → **0,57** · pickup WB/L teto 0,62 → **0,63** · sedan WB/L pode apertar para 0,58–0,61 · hatch frontOverhangRatio 0,52–0,60 → **0,47–0,60** · sedan 0,45–0,52 → **0,42–0,50** · SUV 0,50–0,58 → **0,47–0,55** · pickup 0,42–0,50 manter · SUV C/A e pickup C/A: os arquétipos cobrem só compacto/médio (Tahoe 5,35 m, Hilux 5,33 m e F-150 5,89 m fora). `frontOverhangRatio` assumido como balanço D ÷ (D+T) — confirmar no código.

### C.6 Protocolo de medição e lacunas

Protocolo: desenho vetorial 1:25 em mm ou foto lateral ortográfica com C/A conhecidos → x% = px ÷ px_comprimento × 100 · y% = (1 − py ÷ py_altura) × 100 · validar balanço D + WB + balanço T = C (±1%) e Ø do pneu (±2%). Lacunas: pilares B/C sem tabela publicada · pontos de controle sem medição direta (the-blueprints.com: US$ 20–25/desenho, só previews consultados) · beltline em mm e DLO% não medidos · balanço dianteiro do Golf Mk8 não publicado · Golf Variant WB 2669 vs. 2680 mm · Strada: balanço de 760 mm é da geração 1996–2001, não usar na 2009–2020 · 11 de 22 segmentos com n=1 · F1: comprimento prático 5,72–5,78 m (usado o limite 5,63 m) · vão livre verificado só em 3 presets · H-point fora do escopo desta fase.

---

## Apêndice D — Fase 4: aero (estimador de Cd), validação e física (2026-12-04)

**Convenção:** ✅ verificado · ⚠️ faixa de projeto · 🔢 calculado. Somente leitura: nenhum teste, build ou render foi executado.

> **Cd estimado ≠ Cd medido.** O estimador é feedback de projeto (comparar receitas, ordenar, sinalizar absurdos), não medição. Variação entre túneis: ±5%. Melhor surrogate de ML: MAE 0,007–0,010 vs. CFD. Estimador analítico v1: MAE ~0,020 vs. âncoras reais. Exibir sempre com 2 casas + incerteza (ex.: `Cd ≈ 0,29 ± 0,02 (estimado)`), nunca 3 casas.

### D.1 DrivAerNet++ — o que dá e o que não dá

Dataset: 8.000 carros, CFD OpenFOAM k-ω SST (24M células, 30 m/s), ~3M CPU-horas. Baseline DrivAer (sedã médio Série 3 + A4): 3 traseiras × 2 underbodies × 3 rodas. **Os 26 parâmetros são deltas do baseline, não valores absolutos** — não importar como faixas de gerador. Cd do baseline ✅ (CFD / túnel TUM): fastback liso **0,236** / 0,243 · fastback detalhado **0,269** / 0,275 · notchback liso **0,234** / 0,246 · estateback liso **0,280** / 0,292 (todas as diferenças < 5%). Deltas ✅: underbody detalhado − liso = **+0,032** (túnel e CFD) · estateback − notchback = **+0,046** · notchback − fastback ≈ 0. Rodas ≈ 25% do arrasto total; rodas+espelhos+underbody = +142% (CFD) sobre o corpo liso. Benchmark: critério do paper MAE < 0,005; RegDGCNN faz 0,0069 (só fastback) e 0,0093 (todas as categorias, R² 0,64) — nem o melhor ML atinge 0,005 generalizando. Limites do dataset: sem SUV, picape, van ou monovolume. VehicleSDF: 7 parâmetros geométricos + Cd (o conjunto mínimo — o mesmo do VehicleCraft). TripOptimizer: otimização por Cd alvo, R² 0,93, até −11,8% validado por CFD — referência para um futuro modo “otimizar para aero”. 3DID: fonte secundária, verificar no arXiv.

### D.2 Estimador v1

`Cd_est = Cd_base(categoria) + Σ Δᵢ`. Bases: sedan fastback **0,236 ✅** · sedan notchback **0,234 ✅** · sedan kammback 0,236 ⚠️ · hatch **0,280 ✅** (estateback) · wagon 0,29 ⚠️ · SUV 0,32 ⚠️ · SUV boxy 0,52 ⚠️ (Classe G 0,54 ✅, Defender 0,59 ✅) · pickup **0,394 ✅** (Hilux VIII) · F1/cockpit aberto/pioneiro: **recusa** (fora do escopo). **Regra de referência:** deltas de underbody/rodas/espelhos/grade só nas bases DrivAerNet++ (referência lisa); nas bases-âncora (produção típica) só os deltas † — senão é contagem dupla.

Correções: C1 underbody **+0,032 × u ✅** (u: EV 0,0 · híbrido 0,3 · combustão 80s 0,9 / 90s 0,8 / 2000s 0,6 / moderno 0,35 ⚠️) · C2 rodas abertas lisas −0,005 ⚠️ · C3 rodas fechadas −0,010 ⚠️ · C4 difusor: curva abaixo · C5 rampa: mesma curva ⚠️ · C6 sem espelhos −0,008 ⚠️ · C7 grade fechada −0,005 ⚠️ · C8 teto aberto +0,040 † · C9 teto solar/panorâmico +0,002/+0,003 ⚠️ † · C10 roof rails +0,005 ⚠️ † · C11 spoiler lip +0,002 / wing +0,008 / gt-wing +0,015 / formula-wing +0,020 ⚠️ † (Cd sobe, Cl desce — **Cl não é modelado**) · C12 era 80s +0,030 / 90s +0,015 / 2000s +0,005 ⚠️ † · C13 nariz boxy +0,015 ⚠️ † · C14 cladding total +0,010 ⚠️ †.

Curva do difusor (IATS 2013, CFD 2D; ângulo da horizontal): 0° → 0,000 · 3° → −0,001 · 6° → −0,002 · 9° → +0,013 · 12° → +0,016 · 15° → +0,016. Interpolação linear; θ<0°: +0,001×|θ| ⚠️; θ>15°: clamp +0,016. Ótimo em ~5–7°; acima de ~9° penaliza; acima de 14° o difusor “stalla” (IJAE 2026). Chalmers 2012: difusor + cover plates −10% no sedã, −2–3% na wagon.

**Exemplo (Golf Mk8 / preset compacto-moderno):** 0,280 + 0,032×0,35 (+0,011) + roof-lip (+0,002) = **0,293 → 0,29 ± 0,02**; real 0,275 ✅ (erro +0,018). Área frontal A ≈ 0,85 × L × A = 2,21 m² (= a publicada pela VW ✅); CdA 0,648 m²; arrasto a 120 km/h ≈ 441 N / 14,7 kW (com Cd real: 414 N / 13,8 kW).

**Validação (9 âncoras não-triviais): MAE 0,020**, viés −0,002, 6/9 dentro de ±0,02. Lucid 0,221 vs. 0,197 (+0,024) · Model S 0,226 vs. 0,208 (+0,018) · EQS 0,221 vs. 0,200 (+0,021) · Cerato 0,258 vs. 0,27 (−0,012) · Golf 0,293 vs. 0,275 (+0,018) · Togg T10F 0,221 vs. 0,24 (−0,019) · Corsa 0,304 vs. 0,32 (−0,016) · Grandeur 0,258 vs. 0,29 (−0,032) · Classe G 0,520 vs. 0,54 (−0,020). Vieses: EVs aero superestimados (sem termo de flush handles/venezianas/underbody “além de liso” — v2: aero package −0,010 a −0,020 ⚠️); sedã grande subestimado (sem termo de tamanho/resfriamento — v2: +0,01 ⚠️); base boxy é faixa, não ponto. **Plug-in:** `asset.metrics.cdEstimate` (derivado), função pura, saída `{ cdEstimate (2 casas), uncertainty: 0,02, basis, contributions }`; warnings `CAR_CD_OUT_OF_SCOPE` e `CAR_CD_HIGH` (>0,45). V2: surrogate LightGBM/XGBoost no split paramétrico do DrivAerNet++ (tabela 26 params + Cd, não os 39 TB), meta MAE < 0,01 no envelope sedan/hatch/wagon.

### D.3 Colisores

Primitivas O(1) > hull O(log n) > trimesh (10–100×, só estático). Colisor com 5–15% dos triângulos de render. Corpo dinâmico: **nunca trimesh**; hull único é errado (preenche arcos, vão da caçamba e espaço sob o carro). Composto recomendado: **carroceria inferior = 1 caixa** (x ±largura/2 sem espelhos · y vão livre→beltline · z traseira→nariz) + **cabine = 1 caixa** (tumblehome, beltline→teto, cowl→fim do teto) + **caçamba = piso + 4 laterais finas** (hull preencheria o vão) + **rodas = nenhum corpo no raycast** (cilindro por roda se forem corpos) + espelhos/spoiler/grade/faróis/interior = **sem colisor**. Rejeitado: hull por parte e VHACD (toolchain fora do repo, hulls não deriváveis da receita). **Regra de ouro: colisor e roda são calculados dos mesmos números que geram a malha** (groundContacts e sockets de eixo já existentes são o ponto de encaixe). Exemplo (receita default + 205/55R16, r 0,316): halfTrack 0,716 · rodas (±0,716; 0,316; ±1,24) · arco 0,348 · caixa inferior half-extents (0,83; 0,37; 1,93) · WB/L 64,4% · H/Ø 2,31.

### D.4 Suspensão, direção e RaycastVehicle

Ângulos ✅ (da vertical): caster 2–8° (corrida 7–10°) · KPI/SAI 7–15° · camber −1,5° a +1° (esporte até −3°) · toe até 3 mm. Trilha mecânica 🔢: `t = r·tan(caster)` (r 0,316, caster 4° → 22 mm). Ackermann 🔢: `cot δext − cot δint = bitola/WB` (1,55/2,48, δint 35° → δext 26,0°) — **gap: um único `maxSteerDegrees` (35° ✅ no código) para as duas rodas**; derivar o externo. O RaycastVehicle (cannon-es) **não tem caster/KPI/camber** — só raios + forças: guardar os ângulos como derivados por classe ⚠️ (FWD caster 3–5°/KPI 8–12° · RWD esportivo 5–7°/7–10° · SUV 3–5°/9–13° · pickup 2–4°/10–14° · F1 7–10°/5–8°), aplicar no visual da roda e usar a trilha na força de direção. Curso total ✅: esportivo 51–102 mm · hatch/sedan 76–127 (compacto 100–150) · SUV 150–180 · pickup/off-road 200–250; jounce 60–70%, rebound 30–40%. Arch gap ⚠️: esportivo 20–30 · sedan 30–45 · SUV/pickup 40–60 mm (folga radial regulamentar: ≥10 mm EU / ≥5 mm JP-EUA ✅). Regra ⚠️: `jounce ≤ archGap + 10 − 5 mm` → warning `CAR_SUSPENSION_ARCH_CLASH`. Código hoje: folga fixa de 32 mm → parâmetro por classe (0,020–0,030 / 0,030–0,045 / 0,040–0,060).

Mapeamento cannon-es: `radius` = raio ISO · `chassisConnectionPointLocal` = (±halfTrack; yConn; ±WB/2), halfTrack = largura/2 − pneu/2 − 0,012 ✅ · `suspensionRestLength` = yConn − raio (fixação acima do arco, abaixo da beltline; starters ⚠️ hatch/sedan 0,28–0,32 m · SUV 0,33–0,38 · pickup 0,36–0,42 · esportivo 0,20–0,25) · `maxSuspensionTravel` = curso por classe · `suspensionStiffness` = `m·g ÷ deflexão estática` (deflexão 25–35% do curso; starters ⚠️ 18–25 / 20–30 / 28–40 / 35–55 / 30–50 kN/m) · damping por ζ 0,2–0,3 (conforto) a 0,6–0,7 (esporte) · `frictionSlip` 1,4–2,8 · eixos derivados de `base.forwardAxis`, não assumidos. **Aviso de escala:** demos públicos usam chassi de 80–150 kg; carro real tem 1.200–2.500 kg — derivar k da massa e validar pelo assentamento (compressão estática 25–35% do curso).

### D.5 LOD

| Plataforma | LOD0 | LOD1 | LOD2 | LOD3 |
|---|---|---|---|---|
| **VehicleCraft atual** | **36.000 ✅** | **18.000 ✅** | **9.000 ✅** | — |
| Racing herói PC/console | 40–80k | 15–25k | 4–8k | 0,5–1,5k |
| Open-world tráfego | 8–15k | 3–5k | 0,5–1,5k | 200–400 |
| Mobile veículo | 3–8k | 0,8–2k | 200–500 | — |
| Herói PC/console c/ interior | 150–400k | 50–60% | 20–25% | <10% |

A cadeia ×1/×0,5/×0,25 casa com as reduções padrão ✅. LOD2 9k está acima da banda racing — cortar para ≤8k e adicionar **LOD3 ×0,10 (~3,6k)**; tráfego: cadeia 8k/2k/0,5k. O gargalo atual é textura/bake (GLB ~6,5 MB; bake 512 px ~330 ms vs. meta 150 ms), não triângulo — medir `renderer.info`.

### D.6 Checklists de regressão

Numérica (por preset, 3 LODs, da receita — não da malha): N1 WB/L ±0,5 pp e na banda do segmento (Apêndice C.3) · N2 H/Ø ±0,05 · N3 estufa % ±2 pp · N4 balanços ±1 pp · N5 Cd ±0,02 vs. âncora · N6 triângulos: teto rígido 36k/18k/9k · N7 determinismo bit a bit (já existe) · N8 isolamento por sub-seed (já existe) · N9 validação semântica sem erros · N10 altura do farol: warning <0,55 ou >1,20 m · N11 folga radial ≥10/≥5 mm · N12 colisores: tolerância zero · N13 H-point/headroom (quando existir). Cd esperado por preset: base 0,29 · popular 0,33 · Golf **0,29** · hot-hatch 0,31 · rx7 0,33 (investigar) · roadster 0,29 (investigar) · EV urbano 0,27 · aventureiro 0,34 · sedan 0,26 · cupê clássico 0,28 · perua 0,30 · SUV 0,33 · picapes **0,39** · envelopado 0,29 · retro 0,31 · abandonado 0,33 · F1/pioneiro: fora do escopo.

Visual (a construir): Playwright + SwiftShader, 19 presets × 3 LODs × 3 vistas = 171 screenshots + detalhes nos 5 âncoras; baseline travado na 1ª rodada; SSIM ≥ 0,98 e <0,5% de pixels ⚠️ (calibrar). Comandos (não rodados): `npm ci` · `npm run typecheck` (zero erros) · `npm test` (**54/54**) · `npm run build` (bundle ~713 kB) · `npm run dev` + SwiftShader (console limpo, triângulos por LOD ±5%, GLB ~6,5 MB, bake registrado). Testes novos propostos: `proportions.test.ts`, `cd-estimator.test.ts`, `physics.test.ts`. **Ordem: P0-2 (validador) antes de P0-1 (spline); travar baselines antes de mudar geometria.**

### D.7 Lacunas da Fase 4

Sem túnel/CFD próprio (Cd de literatura, não medido) · estimador validado em 9 âncoras, não nas 8.000 formas · DrivAerNet++ sem SUV/picape/van · correções C2/C3/C5/C6/C9–C14 sem fonte primária lida · difusor θ<0° placeholder e rampa sem dado · **sem massa/inércia/CM no repo** (rigidez só tabelada) · sem modelo de pneu (Pacejka) · caster/KPI fora do raycast; Ackermann não implementado · sem LOD3/cadeia de tráfego/orçamento de draw calls · **sem Cl (downforce)** · área frontal 0,85×L×A checada em 1 carro (o correto é projetar a malha) · `npm test`/build/WebGL **não rodados** · F1 e pioneiro fora do envelope de tudo · herdadas: calibração de blueprint, pilar B/C, beltline, DRL Volvo/Kia, Ø de projetor anos 90, olho sobre H-point, PBR exato de acabamentos especiais.

---

## Apêndice E — Fase 5: as outras 13 famílias (2026-12-04)

**Convenção:** ✅ verificado · ⚠️ faixa de projeto · 🔢 calculado. Base: fichas e pesquisa interna do repo (`docs/vehicles/`, `docs/research/families/`) + verificação nova em 2026-12-04 (CG 160, Volvo FH, Marcopolo Torino, Icon of the Seas, Starship/Super Heavy, UH-60, Zubr, Lagoon 46, R44, Bayliner VR5, 787-9). Somente leitura.

**Núcleo herdável:** `base.*` (100%) · padrão layout puro + validação + sub-seeds + `generatorVersion` · `loft.ts` (casco, fuselagem, cabine, corpo de nave) · `lathe.ts` · `sweep.ts` · `panel.ts` · `lights`/`glazing` com overrides. **Não herdável:** `layout.ts` do carro — cada família ganha seu `compute<Family>Layout()`. **Escala:** `scaleMultiplier` 0,25–4× e schema até 5,20 m não comportam navio (460 m) nem Starship (123 m) — cada família grande com seu range de comprimento.

### E.1 Priorização e dependências

| Pri. | Família | Esforço ⚠️ | Módulo-ponte | Depende de |
|---|---|---|---|---|
| **P0** | `ground.motorcycle` | M (1–2 sem.) | `wheel-set` v3 (raios) + `sweep` | — |
| **P0** | `ground.bicycle` | P–M (1 sem.) | `wheel-set` v3 (raios) + `sweep` | moto (v3) |
| **P0** | `water.boat` | M (1–2 sem.) | `hull` v1 + `propulsion` v1 | — |
| P1 | `ground.truck` | G (3–5 sem.) | `wheel-set` v3 multi-eixo + `implement` | `car` (picape) |
| P1 | `ground.bus` | M–G (2–4 sem.) | `seating` v2 + `door-mechanism` + `bellows` | truck ou van |
| P1 | `water.speedboat` | P–M (1 sem.) | `hull` v2 (deep-V) | boat |
| P1 | `water.sailboat` | M (1–2 sem.) | `rigging` v1 | boat (+ multicasco na v1) |
| P2 | `ground.animal-cart` | P–M (1 sem.) | `harness`/`draft-animal` | `wheel-set` v3 |
| P2 | `air.plane` | G (3–5 sem.) | `wing-set` v1 + `propulsion` v2 | — (antes do helicóptero) |
| P2 | `air.helicopter` | M–G (2–4 sem.) | `rotor-set` v1 | plane |
| P3 | `ground.hovercraft` | M–G (2–4 sem.) | `hull` v3 (colchão/saia) | boat + plane |
| P3 | `water.ship` | G (4–6 sem.) | `hull` v2 (escala) + `deck-equipment` | boat + speedboat |
| P3 | `space.starship` | M–G (2–4 sem.) | `heat-shield` + `stage` | plane + propulsion v2 |

**Regra de ouro:** nenhuma família começa antes do seu módulo-ponte (lancha antes do barco duplicaria o `hull`; helicóptero antes do avião duplicaria o `propulsion` v2). **Custo total:** ~199 parâmetros próprios + ~21 chaves de módulo, 9 módulos novos/estendidos (~3× o carro) — revisar o custo de manutenção do schema antes de fazer as 13 em sequência.

### E.2 Moto (`ground.motorcycle`)

Tipos: standard/naked · cruiser (chopper, bobber) · sport · touring (390–410 kg) · sport touring · off-road · adventure · scooter (Vespa 1946) · underbone (Super Cub 1958) · moped. Âncoras ✅: Super Cub C100 1780×570×610, WB 1180, banco 760, 65 kg · CG 160 Titan 2030×747×1094, WB 1311, banco 796, 120 kg · MT-07 WB 1400, banco 805 · YZF-R1 2055×690×~1166, WB 1400, banco 860 · Sportster Nightster banco 640. WB/C 🔢 0,65–0,68 → faixa ⚠️ 0,64–0,69. Rake ✅ R1/MT-07 24°, trail 100/90 mm; legal (um estado EUA) 20–45° e 51–356 mm. Pneu em código de moto (`120/70ZR17`), não ISO de carro. Gramática: quadro (9 tipos — a “carroceria”) · tanque (o “capô”) · garfo/rake/trail · guidão · motor visível (a “grade”) · carenagem · selim. Gerador: ~16 params · `wheel-set` v3 (aro único — o socket já prevê — + raios) · farol único · motor visível + escapamento lateral · **novo motor: varredura de tubos (`sweep`)** · herança do loft **baixa**.

### E.3 Bicicleta (`ground.bicycle`)

Tipos: estrada · gravel · MTB (curso até ~200 mm) · urbana/roadster · BMX 20″ · dobrável · cargueira · elétrica (variante). Âncoras ✅: coluna estrada 71,25–74°, MTB ~70° (60–62° descida), roadster 66–67° · selim ~73° · WB race 985 / all-road 1010 / roadster 1092–1194 mm · stack/reach race 520–560/380–395 mm · rodas ISO 622/584/559/507/406/571 · raios 24–36 (40–48 tandem/BMX) · cubos 100/130/135 mm. WB÷Ø 🔢 ≈ 1,45 — **não usar WB/C**. Gramática: quadro diamante (4 tubos) · guidão · selim (H-point sem número — lacuna) · rodas raiadas · transmissão visível. Gerador: ~16 params · `wheel-set` v3 (raios de arame, pneu ISO em mm) · sem `powertrain`/`lights`/`glazing` · corpo = tubos (`sweep`) · herança do loft **mínima**.

### E.4 Barco pequeno (`water.boat`) — abre o `hull`

Tipos: jon boat (2,4–7,3 m × 0,81–1,52 m) · dinghy (1,8–6,1 m) · canoa (touring ~5,2 m; slalom C1 ≤3,5/C2 ≤4,1 m por regra) · caiaque · outrigger · runabout · piroga. Motor de popa ✅: eixos 15/20/25 pol · até ~15 hp portátil, 15–135 hp até 5,2 m, até 627 hp ≥11 m · espelho 12–14°, espessura máx. 68,58–81 mm. Deadrise ✅ V 6–23°, deep-V ~18–23°. LOA/boca ≈ 2–5 ⚠️. Gramática: casco (flat/V/round-bilge/multi-chine + deadrise + rocker — a “carroceria”) · proa · popa/espelho · gunwale (a beltline) · bancos/travessas · motor de popa (o eixo é regra de compatibilidade, como o ET). Gerador: ~16 params + **`hull` v1 (novo)** + **`propulsion` v1 (novo)** · luzes de navegação · herança do loft **ALTA (o melhor caso)** — casco = loft com seção em V + rocker + sheer. Desbloqueia 4 famílias.

### E.5 Caminhão (`ground.truck`)

Classes GVWR EUA ✅: leve ≤3.856 kg · ≤6.350 · médio ≤11.793 · classe 7 ≤14.969 · pesado >14.969 kg. Cabine: conventional vs. COE (Scania convencional até 2005), day/sleeper, basculante (Sisu 1962). Âncoras ✅: Volvo FH 500 5,88×2,50×3,50, WB 3,5, balanço D 1,365, 5ª roda 1,11–1,24 m · FH12 7,24×2,47×3,22, WB 3,7 · FH16 7,14×2,50×3,44, WB 3,6, até 780 hp · conjunto UE ≤16,5 m/40 t · BR 18,60 m, L 2,60, A 4,40 · EUA L 2,6 m, 36 t. WB/C do cavalo 0,60 🔢; do conjunto ≈ 0,21 — **não aplicar WB/L do carro ao conjunto**. Gramática: cabine (3,2–3,5 m de altura — “todo cabine”) · longarinas visíveis · implemento (8+ tipos, módulo novo) · 5ª roda · chaminés/tanques/luzes de gabarito · 315/80R22.5 com rodado duplo. Gerador: ~14 params · conjunto = **2 veículos articulados** (2 bounds + articulação) · herança do loft **ALTA na cabine, NULA no conjunto** · fazer antes `car.frameType`/`cabType`/`bedLength`.

### E.6 Ônibus (`ground.bus`)

Tipos: urbano · rodoviário · midi · articulado (~18 m) · biarticulado (~25 m) · dois andares · escolar EUA (amarelo 1939) · trólebus. Âncoras ✅: Citaro K 10,633 / solo 12,135 / G 18,125 × 2,55 × 3,13 m · Marcopolo Torino 13,48×2,55×3,28, até 47 sentados · Viale BRT 28 m, até 270 · limites UE L 2,55/A 4,0 · BR L 2,60/A 4,40, articulado 18,60 m · escolar EUA máx. 13,7×2,59 m, 66–90. C/L 🔢 4,76 — **a largura é travada por lei; variam comprimento e eixos**. Gramática: caixa de nariz reto + letreiro de destino · portas 1–4 (`door-mechanism` novo) · janelas contínuas · fole (`bellows` novo) · pod de teto · piso (altura = o “H-point” do ônibus, sem número — lacuna). Gerador: ~13 params · `seating` v2 com fileiras · herança do loft **ALTA** (“hatch esticado ao extremo”).

### E.7 Carroça (`ground.animal-cart`)

Tipos: cart 2 rodas · wagon 4 rodas · carruagem · coche · carro de boi (canga) · carreta CR · hand cart. Âncoras ✅: carro de boi BR — mesa 3×1,30 m, cabeçalho 4,5–5 m, eixo 1,65 m, roda 1,20 m, canga 1–1,5 m · museu 142×180×559 cm · wagon twenty-mule: caixa 4,88×1,83 m, roda traseira 2,13 m · roda de Ljubljana: raio 70 cm · cavalo de tração 163–193 cm, 640–910 kg. Roda÷mesa 🔢 0,40 (carro: ~0,16); 2 rodas = ~40% menos força de tração que 4 ✅. Gramática: mesa · roda de madeira com meião (Ø 0,6–2,1 m) · cabeçalho+canga · toldo · animal (módulos `harness`/`draft-animal` novos). Gerador: ~16 params · herança do loft **BAIXA**.

### E.8 Lancha (`water.speedboat`)

Tipos: skiff · bowrider · center console* · cabin cruiser · runabout · motor yacht · speedboat >50 nós (*não coberto pela fonte). Âncora ✅: Bayliner VR5 — LOA 6,20 × boca 2,55 m, deadrise 20°, calado 0,91 m, 250 hp sterndrive/150 popa, ~1.516 kg. Razão velocidade/comprimento ✅: 1,34–2,5 semi-deslocamento · >2,9 “planeio verdadeiro” — é o “Cd” da lancha → `metrics.speedLengthRatio` derivado. LOA/boca planante 4–5:1; runabout 2–3 (VR5 2,54 🔢). Gramática: casco em V com steps/strakes e fundo reto à ré · espelho 10–16° · convés (o `bodyStyle`) · para-brisa · 1–4 motores 20–600 hp · trim tabs (o “spoiler”). Gerador: ~15 params · `hull` v2 (degraus = estações duplicadas) + multi-motor · herança **ALTA**.

### E.9 Veleiro (`water.sailboat`)

Rigs ✅: sloop (Bermuda, o mais comum) · cutter · ketch · yawl · schooner · catboat · masthead/fractional. Quilhas: fin/full/bilge/centreboard/daggerboard/canting; lastro 20–50% ✅. Âncoras ✅: Optimist 2,36×1,12, mastro 2,26 m · J/24 7,32×2,71, calado 1,22, 1.406 kg · Hobie 16 5,05×2,41, mastro 8,08 m · Oceanis 40 12,14×3,91, calado 1,90, lastro 28,5% 🔢 · Lagoon 46 14,5×7,96, vela 127 m². LOA/boca 🔢 2,1–3,10; cat 1,82. D/L ✅: <100 ultraleve a 300–400 pesado (<70 pode planar) · SA/D ✅ 14–30. Gramática: casco de deslocamento · quilha (a “roda”) · mastro até 1,6× LOA · velas (painel curvado — a “pintura”) · cordame · leme. Gerador: ~17 params + **`rigging` v1 (novo)** · `hull` com multicasco (`hullCount`) já na v1 · herança **ALTA no casco, NOVA nas velas**.

### E.10 Navio (`water.ship`)

Classes ✅: contêiner (Panamax 3.001–5.100 TEU · New Panamax 10.000–14.500 · ULCV >14.500) · graneleiro (Panamax 60–80k · Capesize >80k DWT) · petroleiro (VLCC 200–320k · ULCC 320–550k) · cruzeiro · RoRo. Âncoras ✅: Panamax 294,13×32,31×12,04 · New Panamax 366×49×15,2 · Triple E ~400×59, 18.270 TEU · Seawise Giant 458,45 m, 564.763 DWT · Icon of the Seas 364,75×48,47 (66 máx.), 248.663 GT, 20 conveses · Color Magic 223,70×35. C/boca 🔢 9,10 → 5,53. Bulbo ✅: −12–15% de combustível; inútil <4.000 DWT ou <12 nós. Gramática: casco (C/boca 5,5–9,1, a razão-mestra) · superestrutura · chaminé · convés de carga (escotilhas 45–60% da boca ✅) · gruas/botes/rampas. Gerador: ~15 params, C 40–460 m · **decisão de escala/instancing antes de implementar** (18.270 TEU não são 18.270 peças) · herança **ALTA no casco, BAIXA no resto**.

### E.11 Avião (`air.plane`)

Taxonomia: asa baixa/média/ombro/alta/parasol · biplano · delta/enflechada · empenagem convencional/canard/sem cauda (T/V não cobertos) · trem triciclo/taildragger/bicicleta (posições de motor não cobertas). Âncoras ✅: Cessna 172R 8,28×11,00×2,72, asa 16,2 m², NACA 2412 · A320 37,6×33,91, enflechamento 25°, fuselagem Ø 3,95 m · 737-800 39,47×35,79, 124,6 m² · 787-9 62,81×60,12×17,02, 377 m², fan Ø 2,8 m · 747 enflechamento 37,5°. AR 🔢: 172 7,47 · A320 9,27 · 737 9,45/10,28 · 787 9,59; AR de referência ✅: PA-28 5,6 · A380 7,8 · Q400 12,8 · planador 33,5 · Concorde 1,55. Rodas do trem ✅: 777 12 · A380 20 · An-225 28+4. Gramática: asa (AR 1,5–35, a razão-mestra) · fuselagem circular · empenagem (o `rearShape`) · motores (as “rodas”) · bogies · canopy. Gerador: ~18 params + **`wing-set` v1 (novo — perfil NACA varrido, motor geométrico novo)** + `propulsion` v2 · herança **MÉDIA-ALTA na fuselagem, NULA na asa** · **avião antes do helicóptero**.

### E.12 Helicóptero (`air.helicopter`)

Configurações ✅: cauda convencional · Fenestron (8–18 pás) · NOTAR · tandem · coaxial · entrelaçado · transversal. Sistemas: articulado/semirrígido/rígido; 2–7 pás. Âncoras ✅: R22 rotor 7,67 m/2 pás, MTOW 621 kg · R44 11,66 m, rotor 10,06 m, cauda 1,47 m · Bell 206B rotor 10,16 m · Mi-8 rotor 21,29 m/5 pás, MTOW 13.000 kg · UH-60M rotor 16,36 m/4 pás, cauda 3,35 m inclinado 20°. Rotor÷C 🔢 0,83–1,16 (Mi-8: rotor maior que o comprimento) → faixa ⚠️ 0,83–1,16, a razão-mestra. Rotor principal 300–600 rpm ✅. Gramática: rotor (a “asa”) · viga de cauda · anti-torque (a “grade”: 5 soluções) · cabine bolha · esquis/rodas · stub wings. Gerador: ~16 params + **`rotor-set` v1 (novo)** — único módulo de rotação contínua (clipe novo no contrato de pivôs) · herança **MÉDIA na fuselagem, NULA no rotor**.

### E.13 Hovercraft (`ground.hovercraft`)

Classes ✅: corrida/solo · recreativo · utilitário (SR.N6) · balsa (SR.N4: 250–418 passageiros) · militar (LCAC, Zubr). Âncoras ✅: SR.N4 Mk I 39,68 m, 165 t, 65 nós, hélices 5,8 m · Mk III 56,38×23,77×11,48, 320 t, 70 nós · LCAC 26,80×14,0, 185 t, carga 168,1 m² · Zubr 57×25,6, 555 t, 63 nós · SR.N6 colchão 140 m², voo ~0,57 m. C/boca 🔢 1,91–2,37. Gramática: saia (a “roda”: 0,2–1,5 m) · colchão (o “vão livre” variável) · hélices em pilones Ø 0,4–6,4 m (as “rodas” visíveis) · plataforma sem quilha · lemes/empuxo diferencial. Gerador: ~11 params · `hull` v3 (colchão/saia) · herança **MÉDIA**.

### E.14 Nave espacial (`space.starship`)

**Decisão aberta:** real e ficção na mesma família ou separar `space.rocket`? (esta fase assume a ficha atual). Arquétipos: lançador multiestágio · corpo único reutilizável · orbiter · cápsula · estação · sonda/lander · ficção. Âncoras ✅: Starship Block 2 empilhada 123,1×9 m · Super Heavy 71 m, 33 Raptor, 80,8 MN · estágio superior 52,1 m, ~18.000 ladrilhos (1.400 °C), 21 anéis de 1,83 m · Saturn V 111×10 m · Falcon 9 69,8×3,7 m · Soyuz MS 7,48×2,72 m · Shuttle: baia 18×4,6 m, tanque 47×8,4 m, reentrada 1.600 °C. Esbelteza 🔢 (o “WB/L” da família): Starship 5,6 · Saturn V 11,1 · Falcon 9 **18,9** · Soyuz 2,75. Gramática: estágios (o “entre-eixos”) · nariz/carenagem · bocais em cluster 1–40 (as “rodas”) · flaps/grid-fins (o “spoiler”) · escudo térmico (a “pintura”) · pernas · painéis solares. Gerador: ~16 params + `heat-shield` (ladrilhos por **instancing**) + `stage` · assembly com **empilhamento** de lofts · herança **ALTA no corpo, NULA no resto**.

### E.15 Lacunas da Fase 5

Decisões bloqueantes: real-vs-ficção (starship) · escala/instancing (ship, starship) · `scaleMultiplier` de cena vs. receita. Sem número: altura do eixo do rotor, ângulos de pá, Ø do Fenestron · piso low-floor de ônibus · H-point de moto/bicicleta · chopper e Vespa GTS sem âncora · Hilux como âncora de truck leve. Parcialmente fechados nesta fase: CG 160, FH, Torino, Icon, Super Heavy, UH-60, Zubr, Lagoon 46, VR5, 787-9. Continuam abertos: cavalo americano, WB/piso do Citaro e 7900, diedro típico, T-tail/V-tail, posições de motor, Queen Mary 2, Chinamax/Valemax, cutter/ketch/yawl reais, BMX/dobrável. Escolas regionais só nomeadas; normas pagas não lidas; nenhum blueprint medido.

---

## Apêndice F — Fase 6: fechamento de lacunas (2026-12-04)

**Convenção:** VERIFICADO = fonte primária ou duas concordantes · ÍNDICE = snippet de busca, página não aberta ao vivo · PROPOSTO — SEM FONTE = default derivado pelo relatório, não citar como fato. Escopo: só as lacunas das Fases 1–5.

### F.1 H-point / SgRP (SAE J1100, texto 2001/2002 via archive.org)

| Código | Significado | Valor |
|---|---|---|
| H30 | SgRP → calcanhar | Classe A 127–405 mm · Classe B 405–530 mm |
| H5 | SgRP → solo | sem banda SAE; por segmento abaixo |
| H61 | SgRP → teto | ≈ headroom − deflexão da espuma (~50 mm) |
| H25 | SgRP → base da janela (belt) | um exemplo: 446 mm |
| W9 | Ø do volante | Classe A <450 · Classe B 450–560 mm |
| A40 | ângulo do tronco | Classe A 5–40° · Classe B 11–18° |
| L23/TL23 | curso do trilho | ≥100 mm |
| TH17/H59 | elevação do H-point | Classe A 0–50 mm · Classe B 0 mm |

**Fórmula do SgRP (J1100 JUL2002, VERIFICADO):** `SgRPx = 913,7 + 0,672316·H30 − 0,0019553·H30²` (mm atrás do PRP). Calculado: H30 200→970 · 245→961 · 300→945 · 350→925 · 400→901 · 450→873 · 500→842. A curva cai com o H30 — não linearizar.

**Defaults por segmento:** esportivo/cupê H30 127–220, assento 300–380 mm · hatch/sedan compacto **220–300**, assento 380–450 · sedan/wagon médio 240–300, H5 ≈500–560 · SUV **300–400**, assento 450–550 · picape/SUV grande 350–405, assento 500–600+ · van/caminhão (Classe B) **405–530**. Ressalvas: a divisão 220–300/300–400 é da patente CN114091174B (método, não SAE); as alturas por modelo do guia Alibaba (Camry ≈420, CR-V ≈500, F-150 ≈550 mm) são alegações únicas não verificadas. Parâmetro: `h30_mm` + `h5_mm = floor_z + h30` (`floor_z = vão livre + ~30 mm`); expor os dois.

**Cadeia completa ULSAB (ÍNDICE, carro médio não nomeado):** H5 519 · H30 245 · H31 303 · H25 446 · H17 645 · H18 23° · H40 468 · L53 832 · H6 495 · H35 75 · deflexão 49 mm. Caso de teste do solver: **beltline do solo = H5 + H25 = 965 mm**.

### F.2 Espaço interno por segmento (montadoras, mm)

| Modelo | Headroom D/T | Legroom D/T | Ombros D/T | Quadris D/T |
|---|---|---|---|---|
| Corolla Hybrid 2027 (CA) | 965/942 | 1067/**883** | 1372/1313 | — |
| Corolla 2019 (CA) | 974/942 | 1075/**1051** | 1392/1391 | — |
| Mazda3 2024 | 965/947 | 1074/892 | 1415/1359 | 1387/1293 |
| Civic hatch 2024 | 955/942 | 1074/950 | 1448/1422 | 1380/1242 |
| Impreza 2024 | 1011/965 | 1090/927 | 1443/1405 | 1400/1351 |
| Seltos 2024 | 1016/975 | 1054/965 | 1410/1389 | 1359/1341 |
| Escape 2024 | 1016/998 | 1077/1034 | 1463/1422 | 1402/1354 |
| Outlander | 985–1031/951–993 | 1058–1059/968–1014 | 1470/1420 | 1336–1370/1318–1354 |
| Explorer 2026 (3 fil.) | 1034/1029/988 | 1092/953/808 | 1577/1572/1387 | 1504/1501/1039 |
| Prado 2013 | 1040/1035 | 1070/795 | 1460/1460 | 1460/1460 |
| Santa Cruz 2024 | 1021/1006 | 1052/927 | 1463/1425 | 1384/1359 |

Bandas sintetizadas (não é tabela de fonte): headroom D 955–1040 · legroom D 1052–1092 (o traseiro discrimina: sedan 883–1051, SUV 927–1034, 3ª fileira ~474–808) · ombros D 1372–1577 · quadris D 1336–1504. Teto solar: −25 a −52 mm de headroom. **Divergências:** Corolla traseiro 883 vs. 1051 (gerações/definições L34 vs. L33 — usar a faixa 880–1050); Civic 955 (hatch) vs. 998 (sedan); Outlander diverge entre versões no CarExpert.

### F.3 Banco, volante, painel, pedais

Banco: assento 380–430 mm (código 400±30; esportivo 380; SUV/caminhão 420–440) · largura 460–500 frente, 430–460 trás · encosto (casca) 550–620 + apoio de cabeça 120–180 × 200–260 · A40 típico 20–25° · trilho 200–260 (SAE ≥100) · A27 ~5–12° (ÍNDICE, sem fonte primária). Volante: produção moderna 340–400 mm (360 hatch, 370 sedan, 380 SUV) · aro 25–34 · dish 58–64 · coluna ~23° (ULSAB) · telescópico 40–60 mm (ÍNDICE) · posicionar via H17/H40 a partir do SgRP. Painel: **nenhuma tabela OEM encontrada** (o 1650×780×420 de um infográfico é fraco — não citar); DIN 178×50 / 178×100 (ISO 10487); defaults PROPOSTOS: profundidade 280–420, topo = beltline + 60–120, cluster 300–380, tela 8–15 pol. Pedais (VERIFICADO): vão freio↔acelerador 50–100 mm (JSME 2010); 60 mm + folgas 47,5/30 mm (MESJ 2024); freio ~70 mm acima do acelerador (guia); AHP→BOF 203 mm (J4003); L53 escala com H30.

### F.4 Visibilidade, pilares, beltline

ONU: obstrução binocular do pilar A **≤6°** (carros); APTA/Lion: ≤10° (ônibus/caminhão) — divergência de escopo, codificar 6° para carros. Medido em 38 carros: ≈7° (secundário). Elipse J941 é função do SgRP — não fixar altura do olho. Pilar A ≈80 mm (patente US 10,573,068). **Pilar B: nenhuma largura publicada** — só espessura de chapa 2,2–3,0/3,5–4,2 mm (US9630651B1). **Pilar C: nenhuma largura publicada.** Beltline = H5 + H25; único H25 encontrado: 446 mm (ULSAB).

**Tabela PROPOSTA — SEM FONTE (derivar no código com o comentário da Fase 6):** beltline do solo / H25 / A / B / C / D por segmento — kei 880–950 / 380–420 / 60–80 / 70–100 / 100–160 / — · compacto 950–1010 / 420–460 / 70–90 / 80–110 / 120–200 / — · médio 970–1030 / 430–470 / 75–95 / 85–115 / 140–240 / 100–180 · SUV 1050–1150 / 430–480 / 80–110 / 90–130 / 160–280 / 120–200 · picape 1100–1250 / 440–500 / 85–115 / 95–140 / 180–300 / 130–220 · van 1050–1200 / 420–470 / 80–110 / 90–130 / 150–260 / 120–200 (mm). São os números mais fracos da fase: a tabela não existe publicamente; medir nas 28 âncoras.

### F.5 Fontes pendentes — vereditos

| Fonte | Veredito |
|---|---|
| 3DID | ✅ paper (arXiv 2512.08987, Zhejiang Univ., avaliado sobre DrivAerNet++) · ❌ dataset — refutado · código não encontrado |
| Press kits das âncoras | ⚠️ parcial — só Toyota (Corolla UK 2024, CA 2027, CA 2019); lista das 28 âncoras não estava no briefing |
| r/blender | ❌ nenhum thread encontrado — não citar URL |
| r/cardesign | ❌ nenhum thread; subreddit é vitrine/crítica, não modelagem |
| YouTube | ⚠️ canais confirmados (CG Cookie etc.), nenhum vídeo-ID único |
| SAE J1100/J941 | ✅ definições; edições atuais pagas |
| Transport Canada CVS | ✅ recurso confirmado, não minerado — melhor próxima fonte p/ âncoras |

### F.6 DrivAerNet++ valida o Cd — caminho barato

VERIFICADO: NeurIPS 2024; **8.000 designs no paper vs. 8.150 no README** (divergência); morphs de uma base DrivAer via 26 parâmetros (incl. espessura de pilares A/B/C e posição da maçaneta — faixas só no CSV do repo); estilos fastback/notchback/estateback **apenas** (“SUV” num paper de 2026 = não verificado); campos: STL 500–750k células, Cd/Cl/Cl,f/Cl,r/Cm (média+desvio), área frontal em CSV separado, pressão/cisalhamento VTK, segmentação 29 partes, splits oficiais; OpenFOAM v11 RANS k-ω SST, 30 m/s, solo móvel; tamanho 39 TB alegados vs. ≈11,74 TB somados no Dataverse (divergência); CSV do repo cobre 4.165 linhas; **licença CC BY-NC 4.0**.

MAE de Cd publicados (teste oficial): Neural Concept **0,00222** (vendor) · slice model 0,006046 · TripNet 0,00717–0,00719 · RegDGCNN 0,00931 · PointNet 0,00960 · GCNN 0,01043. **Uso:** baixar só os CSVs de Cd + áreas + o paramétrico (<10 MB); mapear os parâmetros que se sobrepõem; reportar MAE no split de teste — meta ≤0,010 (superar PointNet/RegDGCNN), ≤0,007 (TripNet); estimador manual realista: 0,01–0,03. Limites: base única (sem picape/van/kei/SUV), Cd é CFD não túnel, área varia por forma, CC BY-NC bloqueia uso comercial.

### F.7 Técnicas de interior procedural

Cargen (Blender, >150 params, interior completo com 5 estilos independentes, US$ 21 fechado) = precedente que envia produto — **copiar a arquitetura, não o código**. CRT vehicle-generator (MIT) = precedente aberto, interior na fila (HANDOFF item 6) — copiar gaiola + plano `interior.ts`. Vettura = convenções de nome/ossos (`_cab`, `_seat`, `_dial`/`_needle`/`_glass`). BeamNG = ordem de operações (porta/console → volante fixa bancos/painel → cluster é matemática). **Geometry Nodes: nenhum gerador de interior público encontrado — lacuna confirmada.** Arquitetura recomendada (síntese): módulos independentes pendurados no SgRP — `seat`, `dash`, `steering`, `console`, `doorCard`, `glass`, `mirror`, `wiper`, `handle`, `badge` — cada um recebendo `(H30, H5, segmento)`.

Peças: vidro para-brisa 5,0 / lateral 3,5 / traseiro 4,0 / teto 5,0 mm (visual) · espelho interno 240×65 (mín. 40×80) · externo carcaça 180–220 × 110–140, projeção 120–160 (mín. refletivo 40×70) · limpadores 500–700 / −50–100 / traseiro 300–400 (`driver = 550 + 50·(larg. PB − 1,3)`, preso a 500–700; rótulos em mm são arredondados ±12 mm) · maçaneta visível 140–180 × 20–30, projeção 15–25 (flush 0–5), posição PROPOSTA beltline −80–150 · emblemas: **nenhuma tabela** (PROPOSTO Ø 80–130 / script 150–250 × 25–40) · console 110–160 · espuma PROPOSTA assento 60–100, encosto 50–80, reforço 40–80 (deflexão ULSAB 49/66 mm = correção de headroom).

### F.8 ET, H-point no código, faróis slim

ET (OEM): kei/city **+35–45** · compacto FWD **+35–50** (Corolla E210 39–45, Civic FK 42–50, Camry XV70 40–45) · sedan médio **+40–55** (Camry 2020 +55) · luxo/RWD guias +20–45 vs. **G20 OEM +47** — divergência resolvida codificando **por eixo** (frente +35–50, traseira +20–40 em RWD) · SUV **+35–55** · picape **−12 a +44** (F-150 2022 +34; tabela russa com Explorer/Sportage 0–3 = suspeita, não usar) · esportivo +30–50 frente. Desvio seguro ±5–8 mm → `wheel.et_mm = {front, rear}` + validador `>8 aviso, >15 erro`. H-point: expor `h30_mm`/`h5_mm` como parâmetros; derivar SgRPx, beltline, olho (J941), banco, pedais (L53) e volante (H17); `seat.track_mm`/`seat.rise_mm`.

Faróis: FMVSS 108 montagem (centro) 559–1372 mm; ECE R48 500–1200 mm — **montagem ≠ altura da lâmpada** (o “550” de fonte fraca é arredondamento). Alturas publicadas só de barras auxiliares: 33 mm (Ledson Epix31 Slim), 38–40 mm (Lazer Linear-18, Purelux X-Slim). DRL Thor's Hammer 28 mm = alegação única fraca. **Nenhuma OEM publica altura de farol slim em mm.** Bandas PROPOSTAS: light-bar/DRL **12–30** · slim-LED **30–75** · convencional 75–155 (mantida) · barra auxiliar 33–40 · barra traseira 15–35 → `headlight.type ∈ {conventional, slimLED, lightBar, matrix}` com faixa por tipo; validação de montagem separada.

### F.9 Perguntas abertas

(1) Lista das 28 âncoras + campos de press kit faltantes por carro — CVS canadense é a melhor próxima fonte. (2) Pilares B/C e beltline: medir nas âncoras ou extrair do CSV do DrivAerNet++. (3) Reddit: só resta busca ao vivo logada; não inventar URLs. (4) Faixas dos 26 parâmetros do DrivAerNet++: baixar o CSV e tabular. (5) Painel, emblemas, espuma, telescópico: sem fonte primária. (6) SUV no DrivAerNet++: verificar o categórico de traseira. (7) 39 TB vs. 11,74 TB e 8.000 vs. 8.150: divergências entre fontes oficiais, sem resolução.

## Apêndice G — UI/UX e padronização da CraftSuite (2026-12-04)

Pesquisa de UI/UX para os quatro estúdios (VehicleCraft, PropCraft, RetroCraft, FloraGen) como uma suíte. **Os números são parâmetros de design pesquisados para adotar, não medições das UIs atuais** — nenhum estúdio publicado foi aberto e nenhum CSS/paleta foi inspecionado; só a página do WCAG 2.5.8 foi verificada ao vivo, o resto é `índice`. Recomendação central: **tokens em duas camadas** — primitivos e semânticos da suíte, valores de marca/acento por projeto (padrão Material 3 / Fluent 2 / Carbon / Figma; Adobe mantém Photoshop ≠ Illustrator com o mesmo cabeçalho).

### G.1 Idêntico vs. diferente

Idêntico: barra superior de 56 px (alternador da suíte · lock-up do projeto · busca centrada, ícone <600 px · ações universais Randomizar/Seed, Desfazer/Refazer, Exportar, Configurações, Ajuda, idioma PT-BR/EN · 1 CTA primário — Spectrum); breadcrumbs `CraftSuite / <Estúdio> / <Família> / <Preset>` e deep links `?props=<categoria>`; busca com mesmo componente/atalho (`Ctrl/Cmd+K` ou `/`); presets com mesmo card/metadados e receita JSON versionada; modal de exportação compartilhado (“Arquivo e Exportação”), nome de arquivo `<estúdio>-<família>-<preset>-<seed>`; configurações na mesma estrutura (Interface/Viewport/Desempenho/Acessibilidade, por usuário); ajuda `?` com os mesmos atalhos; componente de painel de parâmetros (seção → subpainel → slider+numérico, ponto de modificado, reverter por linha); chrome do viewport (segmentado de modo de vista, grade/gizmo, LOD, presets de luz, screenshot, gestos); catálogo com grade/lista, chips e contagem por faceta. Diferente: taxonomia e defaults de parâmetros, organização do catálogo (VehicleCraft 1 família; PropCraft 21 famílias/208 presets/7 dimensões; RetroCraft morfologia/rig/animação; FloraGen 72 modelos/7 categorias, vento, PBR, lago), ferramentas de viewport (pose/animação, arrastar no lago), modos de preview (quantização PS1, pintura/cromo, conservação) e acento/superfície de cada projeto. Nota: o relatório cita o VehicleCraft pelo README (68 parâmetros/14 presets); a auditoria do dossiê (§12/Apêndice A) corrigiu para **72 parâmetros e 19 presets**.

### G.2 Tokens iniciais

Espaçamento `0, 2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48` px (M3/Fluent) · padding de painel 12 compacto/16 desktop · gap de seção 16/24 · barra superior **56 px** (Spectrum) · inspetor 320 mín./**360** expandido/**412** grande+, redimensionável 280–480 (M3) · controle 32 px desktop/**44 px toque** · slider: polegar 20 px (24–28 toque), trilha 4 px, toque 44 px · raio por projeto 0–4 (PS1) a 8–12 px; default 8 cards/6 controles/999 pills · tipo: rótulo 12, corpo 14 (≥16 em inputs de toque), seção 14 semibold, título 16–20; **manter a fonte de cada projeto** · foco: outline 2 px, 3:1, offset 2 px · movimento 150/250/350 ms, `prefers-reduced-motion` desliga autorrotação/câmera · elevação 0/2/8/16 dp · z-index: canvas 0, painéis 10, barra 20, sheet 40, modal 50, toast 60. Breakpoints M3 adotados: compacto <600 · médio 600–839 · expandido 840–1199 · grande 1200–1599 · XL ≥1600; margens 16/24; painel vira bottom sheet <600 px. Governança: pacote único `@craftsuite/tokens`; semânticos → primitivos; componentes → semânticos; tema por projeto = modo, não fork; cor/espaçamento hardcoded = bug.

### G.3 Mobile (mantendo o estilo visual)

Inegociáveis: alvo **44×44 CSS px** (48 px em CTAs primários Android — divergência §G.7); ≥8 px entre alvos, ≥12–16 px antes de destrutivas; popovers/menus/diálogos → bottom sheet <768 px, painel único + nav inferior <600 px; sheet com paradas **25% / 50% / 85–90%**, alça 4×32–40 px, botão de fechar explícito; `env(safe-area-inset-*)`; `dvh`/`svh`, nunca `100vh`; inputs ≥16 px; layout a 320 CSS px sem rolagem 2-D; nada só-hover; primárias na zona do polegar (50% inferiores), nav inferior 3–5 itens; detecção por `@media (any-pointer: coarse)` + largura, nunca UA. Decisão: inspetor = painel direito 360/412 no desktop e **bottom sheet standard (sem scrim)** no mobile — espiar 25% (seção atual + Randomizar/Exportar), meio 50%, cheio 90%; catálogo/presets = sheet modal ou tela cheia (grade 2 colunas, miniaturas ≥96 px); exportar/config/ajuda = modal centrado no desktop, sheet modal ≤640 px no mobile; filtros/popovers = action sheet; navegação entre estúdios = alternador no desktop, nav inferior/gaveta no mobile. A gaveta à direita do FloraGen migra para bottom sheet (polegar), ficando só ≥840 px. Gestos (OrbitControls atual: `ONE: ROTATE, TWO: DOLLY_PAN` — **não** documentar pan de 3 dedos): 1 dedo/botão esquerdo orbita (`rotateSpeed` ~0,5 no toque), roda/pinça zooma (`zoomSpeed` 0,8), botão direito/2 dedos desloca, `F` enquadra (toque duplo no mobile), `Home`/`0` reseta; a sheet não captura arrastos do canvas. Desempenho: 60 fps = 16,67 ms; pixel ratio ≤1,5 mobile / 2,0 desktop / 1,0 fraco (custo a 1080p: 1×/2,25×/4×/9×); sem AA/sombras no mobile, 1–2 luzes, texturas 512–1024, draw calls <100, Lambert/Basic em aparelhos fracos (Phong 60→15 fps em ≤4 núcleos); `THREE.LOD` 0/~10/~50; qualidade Auto/Alta/Média/Baixa + degradar durante o arrasto; **degradar resolução/sombras/AA, nunca paleta/estilo/quantização PS1**. Por projeto: VehicleCraft — sheet com abas Parâmetros/Pintura/Pose/Animação, amostras de 44 px, chips de câmera acima da sheet; PropCraft — catálogo em tela cheia primeiro (busca no topo, filtro → sheet modal com Aplicar), 7 dimensões como chips de 44 px acima da sheet, estilo/conservação segmentados; RetroCraft — PS1 intocado, abas Corpo/Rosto/Roupa/Pose, polegares de 28 px com snap, turntable em destaque, presets de 96 px; FloraGen — sheet standard (espiar = vento + estilo), Estúdio PBR em tela cheia (5 canais em linhas), arrasto no lago fica no canvas, cenários como 4 chips grandes.

### G.4 UI de parâmetros

Hick (`RT = b·log₂(n+1)`) + Miller 7±2 (Cowan ~4): 4–7 seções de topo, 4–7 controles visíveis por seção, resto em subpainéis recolhíveis; ordem frequência × impacto (VehicleCraft: Corpo → Rodas → Pintura → Luzes → Interior → Animação → Avançado; PropCraft: as 7 dimensões são as seções); Avançado recolhido, ponto de modificado, Reset por seção; coluna única com coluna de rótulo de 40% (análogo `use_property_split`). Busca no topo do inspetor (`Ctrl/Cmd+K`/`/`), ao digitar, com sinônimos pt-BR+en, contagem de resultados, `Esc` limpa; facetas NN/g com contagem, sem opções de resultado zero, “Limpar tudo”; **ao vivo no desktop, lote com Aplicar no mobile/regeneração >~100 ms**; busca não move o viewport. Controles: slider sozinho só para relativo/aproximado; numérico sozinho para exato/teclado; **slider + numérico sincronizados = default da suíte**; segmentado ≤7 opções; dropdown 8+; toggle binário imediato; cor = amostras de 44 px + hex. Slider: trilha 4 px, polegar 20/28 px, toque 44 px, valor tabular com unidade, mín/máx nas pontas, snap 1/5/10%, escala log quando cabível, `aria-value*`, setas nativas; alternativa ao arrasto obrigatória (WCAG 2.5.7). Desfazer: `Ctrl/Cmd+Z`; refazer **ambos** `Ctrl+Y` e `Ctrl/Cmd+Shift+Z`; ≥50 passos; arrasto = 1 passo (commit ao soltar); **Randomizar/geração inteira = 1 passo** (RustEdit); travas por parâmetro (do FloraGen, generalizar); seed sempre visível, copiável, redigitável, vazia = aleatória com a usada anunciada/registrada; determinismo seed+params+versão; receita JSON com seed + versão de schema + migração (PropCraft V2); presets do usuário separados dos oficiais, aplicar = 1 passo. **Comparar A/B:** snapshot = A, estado atual = B; Dividido/Lado a lado/Wipe; segurar `A/B` mostra B e soltar volta; snapshots no Histórico (máx. 4), restaurar = 1 passo. Reset: reverter por linha (só se modificado — Houdini), por seção, do estúdio (com confirmação). Conflitos: **não** ligar Randomizar ao `R` (é Rotação no Unreal/Blender) — botão + `Ctrl/Cmd+Shift+R`; `F` enquadrar, `G` gizmo/overlays, `1–5` modos de vista (diverge do Maya, documentar).

### G.5 Viewport

`enableDamping 0.05`, `min/maxDistance` + `maxPolarAngle` por modelo; gizmo de navegação no canto superior direito (X vermelho/Y verde/Z azul, clique na face = vista, centro = Persp/Orto); grade Y=0 com fade (tecla crase ou barra — `G` é do gizmo); presets de câmera em chips; turntable desligado por padrão e com `prefers-reduced-motion`; gizmo de transformação só onde faz sentido (`W/E/R` só se implementado). Modos de vista (segmentado, exclusivos): `1` Texturizado/Iluminado (default) · `2` Sólido · `3` Wireframe · `4` Wireframe sobre sombreado · `5` Sem luz/Flat · Raio-X por toggle — numeração própria da suíte (Maya 4/5/6/7, Unreal Alt+2/3/4 e Blender `W` são incompatíveis entre si). Luz: Estúdio (PMREM RoomEnvironment) · Claro · Escuro · Ardósia · Ateliê (os cenários do FloraGen generalizados), rotação de ambiente, exposição EV 0, fundo opacidade/desfoque; defaults: VehicleCraft/PropCraft Estúdio, RetroCraft Escuro ou Estúdio, FloraGen Claro. LOD: seletor 0/1/2 + Auto; status com triângulos + draw calls (mono 12 px); mobile Auto, desktop LOD 0. Screenshot/exportação: presets Viewport, 1080×1080, 1920×1080, 3840×2160, personalizado, fundo transparente, incluir grade/gizmo (off); **renderizar e capturar na mesma chamada** (`renderer.render(...); canvas.toBlob(...)`) — senão o Chromium devolve branco; `toBlob` > `toDataURL`; alta resolução via `setSize` temporário; **não** usar `preserveDrawingBuffer: true` global; download por object URL + toast (“Exportado — GLB de 1,2 MB · seed 483920”).

### G.6 Acessibilidade e i18n

Meta **WCAG 2.2 AA**: texto 4.5:1, grande/UI 3:1 (1.4.3/1.4.11 — conferir cada paleta na sua superfície; significado nunca só pela cor); alvos ≥24 px AA (2.5.8, **verificado ao vivo**: “pelo menos 24 por 24 pixels CSS”, com a regra dos círculos de 24 px) e **44 px como alvo de design** (2.5.5 AAA); texto a 200% (1.4.4); reflow a 320 px (1.4.10); teclado para tudo (2.1.1), teclas únicas escopadas ao foco + toggle de desligar (2.1.4); foco não obscurecido pela sheet/barra (2.4.11) e anel 2 px/3:1/offset 2 px (2.4.13); alternativa ao arrasto (2.5.7); pausa para autorrotação/vento/lago (2.2.2) e `prefers-reduced-motion` (2.3.3); estrutura programática com `<h2>`, `fieldset/legend`, `label for` (1.3.1) e alt em miniaturas (1.1.1). Canvas: decorativo → `aria-hidden="true"`; significativo → `role="img"` + `aria-label` **e** controles DOM paralelos + resumo textual da receita (família + preset + parâmetros-chave + seed) em `aria-live="polite"` + alternativa em lista/tabela do catálogo; wrapper `tabindex="0"` com instruções (“Setas orbitam, +/− zoom, F enquadra, Escape sai”); não roubar setas/espaço globalmente. I18n: `pt-BR` default + `en-US`, tags BCP 47, `<html lang>` junto, URL `/pt-br/` vs. `/en/`; alternador na barra com nomes próprios (“Português (BR)”/“English (US)”), escolha persistida, sem fallback silencioso; **traduzir o chrome primeiro** (cabeçalho, nav, settings, ajuda, erros, modal de exportação); chaves estáveis, plurais CLDR/`Intl.PluralRules`, formatos via `Intl` (`12.345,67` vs. `12,345.67`; DD/MM/AAAA vs. MM/DD/AAAA), sem inferir moeda/fuso; projetar para expansão de +30–50% e usar propriedades lógicas; identificadores técnicos em inglês no código, rótulos localizados, busca bilíngue; pt-PT ≠ pt-BR (não mapear automaticamente).

### G.7 Divergências registradas

(1) Toque 44 (Apple/WCAG AAA) vs. 48 (Material) → 44 mínimo, 48 em CTAs primários; 24 px é piso legal, não design. (2) Breakpoints M3 600/840/1200/1600 vs. Carbon 672/1056/1312/1584, Fluent 480/640/1024/1366/1920, Ant 576/768/992/1200/1600 → M3, testando em 600/768/840. (3) Teclas de vista Maya/Unreal/Blender incompatíveis → CraftSuite 1–5, segmentado como UI primária. (4) Refazer Ctrl+Y vs. Shift+Cmd+Z → ambos. (5) Miller 7±2 vs. Cowan ~4 → 7 = máximo, 4–5 = meta. (6) Filtro ao vivo vs. lote (NN/g) → ao vivo no desktop, lote no mobile/lento. (7) Paradas da sheet 25/50/85–90 vs. detents iOS ~50/~100 → 25/50/85–90 com alça-botão. (8) Pixel ratio 1,5/1,0/2,0 → camadas + Auto por fps. (9) Pan de toque: 2 dedos atual vs. 3 dedos antigo → só o atual. (10) Polegar do slider 16–28 px sem padrão → 20/28 visual, 44 de toque (o WCAG mede a área).

### G.8 Perguntas abertas

(1) Estilo visual atual de cada projeto não auditado (cores/fontes/raios/larguras) — auditar `src/styles.css`/Tailwind de cada repo antes de implementar; não inventar valores. (2) RetroCraft sem contagens/formatos no README — linhas dele são provisórias. (3) Nenhum vídeo do YouTube verificado; fóruns usados: Discourse three.js, fórum Maya, comunidade Adobe. (4) LBI/eMAG (lei brasileira) não pesquisados — WCAG 2.2 AA é só a meta técnica. (5) Desempenho = orientação de guias genéricos; medir no LOD0 mais pesado do VehicleCraft e na árvore mais densa do FloraGen antes de fixar o Auto. (6) Sem testes com usuários — validar 4–7 seções e sheet-vs.-gaveta com 5–8 usuários por estúdio (NN/g) antes de congelar.

Fontes (§19 da página): Spectrum Header; M3 spacing/breakpoints/bottom sheets; Fluent 2 layout; Carbon 2x grid; Blender HIG Layouts e UI API de add-ons; Unity Learn layout; Unreal ViewModes; Substance Display Settings; Houdini UI e parâmetros; Apple HIG tips; WCAG 2.5.8 (W3C, verificado ao vivo); OrbitControls (three-stdlib); NN/g filtros (2); RustEdit procedural panel; Myndlab versions; UXSniff A/B; fórum three.js (screenshot); guias de i18n e estudo ao.dev; repos dos quatro projetos.
