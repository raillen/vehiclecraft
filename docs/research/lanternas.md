# Pesquisa — lanternas traseiras por época, carroceria e carro de referência

[Docs](../README.md) · [lights](../vehicles/modules/lights.md) · [ground.car](../vehicles/families/ground.car.md) · [ADR-12](../decisoes/adr-12-encaixe-acessorios.md) · [dossiê](dossie-pesquisa.md) · [vehicle-references](vehicle-references.md)

Pesquisa de 06/12/2026 para o módulo `lights`. Pedido do mantenedor: as lanternas traseiras tinham só quatro formatos genéricos; faltava variedade e estilos que combinem com os carros de referência. Nada foi copiado: as fontes deram **regras de forma e proporção**, escritas aqui com palavras próprias.

**Fontes lidas (nesta ordem).** Dossiê `VehicleCraft Dossier.html` e `dossie-pesquisa.md` (§4.1, §4.2, Apêndice B.2/§13.2, C.4), catálogo de peças (`catalogo-pecas/catalogo.md`, C21 e C06), `vehicle-references.md`, fichas de `lights` e `ground.car`; depois a web (links no fim). O dossiê trata lanternas em duas frases por época e sem medidas verificadas; por isso a parte de carros reais veio da web.

**Como ler a confiança.** `alta` = fonte textual localizada que diz isto; `média` = fonte confirma parte (ex.: lanterna em duas peças) e o resto é desenho conhecido; `a confirmar` = nenhuma fonte de texto localizada (as páginas da Wikipedia de Uno, Strada e Hilux não descrevem as lanternas): a forma vem do desenho geral do carro e deve ser conferida contra uma foto antes de virar regra.

## 1. Regras que valem para qualquer lanterna

| Regra | Valor | Fonte |
| --- | --- | --- |
| Cor das funções | lanterna e freio vermelhos; ré branca; seta âmbar (nos EUA a seta traseira pode ser vermelha) | [Wikipedia: Automotive lighting](https://en.wikipedia.org/wiki/Automotive_lighting) |
| Altura da lanterna e do freio | 350–1500 mm do chão (ECE R48); 381–1829 mm (FMVSS 108) | dossiê, Apêndice B.2 |
| Tamanho por unidade | 250–450 mm de largura × 80–180 mm de altura (sedã), ⚠️ faixa de projeto, não medida de fábrica | dossiê §13.2 |
| Barra de largura total | 15–30 mm de altura, de ponta a ponta | dossiê §13.2 |
| Padrão "tricolor" do fim da Guerra Fria | retângulo dividido em âmbar, vermelho e branco; **o vermelho é pelo menos tão largo quanto o âmbar e o branco juntos** | [The Autopian](https://www.theautopian.com/our-daydreaming-designer-discovers-the-missing-late-cold-war-era-default-taillight/) |
| Terceira luz de freio (CHMSL) | obrigatória nos EUA desde o modelo 1986 e na Europa desde 1998; fora do escopo do módulo | Wikipedia: Automotive lighting |
| LED nas lanternas | primeiro carro de série em 1993; lente clara "Altezza" a partir de 1998 | Wikipedia: Automotive lighting, [Altezza lights](https://en.wikipedia.org/wiki/Altezza_lights) |

## 2. Tabela de referência por preset

Uma linha por preset (`tests/taillamps.test.ts` confere que o estilo da coluna "Estilo" é o do preset). Formato, divisão em células, cor e posição do carro real; depois o estilo do VehicleCraft que o representa.

| Preset | Carro real de referência (âncora do dossiê C.4) | Lanterna real: formato, células, cor, posição | Estilo | Confiança e fonte |
| --- | --- | --- | --- | --- |
| `car.base` | nenhum (modelo neutro) | — | `vertical-strip` | padrão da família; mantido para não mudar receitas antigas |
| `car.popular-classico` | Fiat Uno (1983) | unidade alta e estreita no canto da tampa; células empilhadas: vermelho grande (lanterna e freio) no alto, seta âmbar e ré clara embaixo | `pillar` | a confirmar: o padrão de três cores é dos anos 80 ([Autopian](https://www.theautopian.com/our-daydreaming-designer-discovers-the-missing-late-cold-war-era-default-taillight/); os comentários de leitores citam Fiat 147 e VW Brasília); a posição vertical do Uno não tem fonte de texto |
| `car.compacto-moderno` | Volkswagen Golf Mk7 (2013–2019) | lanterna em **duas peças**, uma no canto da carroceria e outra na tampa; assinatura de LED em L (coluna vertical e pé horizontal); vermelho com seta âmbar e ré clara | `l-cell` | média: as duas peças aparecem nas listagens de reposição ([Vland, Golf 7](https://vlandshop.com/product/13-19-volkswagen-golf-7-mk7-mk7-5-vland-taillight-w-sequential-indicator/)); a forma em L não tem fonte de texto; LED de série no Mk7.5 ([Wikipedia](https://en.wikipedia.org/wiki/Volkswagen_Golf_Mk7)) |
| `car.hot-hatch` | Toyota GR Yaris (âncora do dossiê) | lanternas de LED nos cantos **ligadas por uma barra de LED de ponta a ponta** na tampa (reestilização de 2024); antes dela, unidades separadas | `full-bar` | alta para 2024: [TopSpeed](https://www.topspeed.com/2024-toyota-gr-yaris-tokyo-auto-salon/), [Henryman](https://henryman.net/2026/02/08/2026-toyota-gr-yaris-review/) |
| `car.tuner-rx7` | Mazda RX-7 FD3S (1992–2002) | **duas lanternas circulares por lado** (freio e lanterna) e seta à parte; nas séries finais, três círculos por lado | `dual-round` | alta: [RX7Club](https://www.rx7club.com/3rd-generation-specific-1993-2002-16/check-out-these-tail-lights-fd3s-334939/), [CarShopGLOW](https://www.carshopglow.com/parts/csg-fd-010/?lg=en); a geração FC passou de quadrada para três redondas em 1989 ([Wikipedia: RX-7](https://en.wikipedia.org/wiki/Mazda_RX-7)) |
| `car.conversivel-roadster` | Porsche Boxster (o dossiê pede declarar o 986) | bloco horizontal largo nos cantos, três células (vermelho, âmbar, claro) | `horizontal-bar` | baixa: sem fonte de texto; estilo antigo mantido |
| `car.eletrico-urbano` | Volkswagen ID.3 | lanternas **finas e horizontais**, baixas na tampa, logo abaixo do vidro; guias de luz 3D em arco, freio em X, seta dinâmica de dentro para fora; no facelift, parte da lanterna passa para a tampa | `slim-strip` | alta: [VW Newsroom](https://www.volkswagen-newsroom.com/en/the-id3-a-new-era-begins-5327/visionary-design-5329), [Car Design News](https://www.cardesignnews.com/cars/design-review-volkswagen-id3/41835.article) |
| `car.aventureiro` | hatch elevado dos anos 90 | sem referência única | `vertical-strip` | padrão da família |
| `car.sedan-familiar` | sedãs dos anos 2000 (Corolla, Civic) | bloco largo que envolve o canto, vermelho com seta âmbar | `wraparound` | baixa: sem fonte de texto; estilo antigo mantido |
| `car.cupe-classico` | cupê americano dos anos 80 | barra horizontal comprida, vermelha, com refletor | `horizontal-bar` | baixa: o dossiê cita a barra de largura total do Sable (anos 80) |
| `car.perua` | perua dos anos 90 (arquétipo Volvo 240/940) | unidade alta, em pé, no pilar traseiro, que envolve a quina | `pillar` | média: a Wikipedia registra lanternas envolventes na perua 240 em 1981 e maiores em 1983 ([Volvo 200](https://en.wikipedia.org/wiki/Volvo_200_Series)); a altura em pé é desenho conhecido |
| `car.suv-urbano` | crossover compacto atual (o dossiê cita Hyundai Kona: "barra total") | lanternas de canto ligadas por barra de LED de largura total na tampa | `full-bar` | média: dossiê §4.1 (barras de largura total nos anos 2020) e §13.2 |
| `car.picape-cabine-dupla` | Toyota Hilux (âncora do dossiê) | lanterna vertical alta na quina da caçamba; células empilhadas: vermelho no alto, seta âmbar, ré | `pillar` | a confirmar: a página da Hilux na Wikipedia não descreve a lanterna |
| `car.picape-trabalho` | Fiat Strada | lanterna vertical na quina da caçamba, mesma lógica de células empilhadas | `pillar` | a confirmar: a página da Strada só cita "novas lanternas" no facelift |
| `car.envelopado` | hatch esportivo atual de 3 portas | barra horizontal com LED | `horizontal-bar` | baixa: estilo antigo mantido |
| `car.formula-1` | monoposto de F1 | uma única luz de chuva central (e luzes pequenas na asa); o soquete é por lado, então não dá para representar | `vertical-strip` | estilo antigo mantido; limite do soquete |
| `car.pioneiro-1900` | Ford Model T (âncora do dossiê) | uma lanterna redonda pequena, a óleo | `round` | alta: o Model T usava lâmpadas a óleo na traseira (Wikipedia: Automotive lighting) |
| `car.retro-ps1` | hatch estilizado | redonda simples | `round` | estilo antigo mantido |
| `car.abandonado` | hatch dos anos 80 (Uno, Gol, Brasília) | padrão tricolor da época | `vertical-strip` | padrão da família; o estilo `tricolor-block` fica disponível no card |
| `car.evo-sedan` | Mitsubishi Lancer Evolution X (2007–2016) | bloco horizontal largo que dobra o canto da carroceria, vermelho com células claras de ré e seta, acima do para-choque e abaixo da tampa | `wraparound` | média, a confirmar: desenho conhecido do Evo X, sem fonte de texto localizada |
| `car.fusca` | Volkswagen Fusca (anos 60) | lanterna pequena sobre cada para-lama traseiro, vermelha; o tamanho e o formato mudam com o ano | `round` | média: desenho conhecido do carro; sem fonte de texto lida nesta entrega (12/12/2026, ADR-20); o card redondo é a aproximação da lanterna pequena |
| `car.mini-classico` | Mini (1959) | unidade pequena e vertical em cada quina da carroceria, vermelha com seta âmbar | `vertical-strip` | média: desenho conhecido do carro; sem fonte de texto lida nesta entrega (12/12/2026, ADR-20); a faixa vertical estreita (`lights.taillampWidthFrac` 0,7) desde 13/12/2026, mais fiel à unidade em pé que o `round` de antes |
| `car.peugeot-205` | Peugeot 205 | bloco horizontal nos cantos da tampa, vermelho com seta âmbar e ré clara | `horizontal-bar` | média: desenho conhecido do carro; sem fonte de texto lida nesta entrega (12/12/2026, ADR-20) |
| `car.opala` | Chevrolet Opala cupê | bloco horizontal baixo nos cantos, acima do para-choque cromado | `horizontal-bar` | média: desenho conhecido do carro; sem fonte de texto lida nesta entrega (12/12/2026, ADR-20) |
| `car.gol-bolinha` | Volkswagen Gol G2 (1994) | bloco horizontal que envolve a quina, vermelho com seta âmbar | `wraparound` | média: desenho conhecido do carro; sem fonte de texto lida nesta entrega (12/12/2026, ADR-20) |
| `car.ka-classico` | Ford Ka (1997) | unidade alta e estreita na coluna, ao lado da tampa | `pillar` | média: desenho conhecido do carro; sem fonte de texto lida nesta entrega (12/12/2026, ADR-20) |
| `car.peugeot-206` | Peugeot 206 | unidade que sobe pela quina da tampa, vermelha com seta clara | `pillar` | média: desenho conhecido do carro; sem fonte de texto lida nesta entrega (12/12/2026, ADR-20) |
| `car.mini-moderno` | Mini (2001) | unidade em pé, oval, em cada quina, com moldura cromada | `pillar` | média: desenho conhecido do carro; sem fonte de texto lida nesta entrega (12/12/2026, ADR-20); o oval vira o card de coluna |
| `car.skyline-r34` | Nissan Skyline R34 | quatro lanternas redondas, duas por lado | `dual-round` | média: desenho conhecido do carro; sem fonte de texto lida nesta entrega (12/12/2026, ADR-20) |

## 3. Gramática: formato × época × carroceria × exemplo × regra de proporção

Doze cards em `lights.taillampShape`: os quatro antigos (geometria congelada pelo golden) e oito novos. Cada novo tem **contorno e emissores próprios**, com a função de cada célula como no carro real. Exemplos marcados com confiança baixa ou "a confirmar" na seção 2 valem com a mesma ressalva aqui.

| Estilo | Época | Carroceria | Exemplos reais | Regra de proporção e de células no VehicleCraft |
| --- | --- | --- | --- | --- |
| `vertical-strip` (antigo) | todas | hatch, picape | lanterna genérica de canto | faixa vertical até 14 cm de largura |
| `horizontal-bar` (antigo) | 80s a hoje | sedã, cupê | barra da traseira americana | até 12,5 cm de altura |
| `round` (antigo) | clássicos, 1900 | qualquer | lanterna a óleo do Model T | círculo único |
| `wraparound` (antigo) | 90s e 2000s | sedã, hatch | Corolla, Civic | bloco que ocupa a largura do canto |
| `tricolor-block` | anos 80 | hatch, sedã | Fiat 147, VW Brasília, Golf (citados nos comentários do Autopian) | retângulo de cerca de 2:1; faixas lado a lado, âmbar 22 %, vermelho 52 %, branco 18 %: o vermelho passa de âmbar mais branco; freio é o núcleo do vermelho |
| `pillar` | anos 80 a hoje | perua, SUV, picape, hatch | Volvo 240/940, Hilux, Strada, Uno | largura de até 12 cm e altura até 30 cm (mais de 2,2 vezes a largura); de cima para baixo: vermelho com freio (58 %), seta âmbar (20 %), ré (14 %) |
| `l-cell` | 2000s e 2010s | hatch, SUV | Golf Mk7, Octavia | duas peças (perna alta no canto e pé baixo para dentro, 2,2 cm entre elas, como a lanterna dividida entre carroceria e tampa); LED de lanterna em L; freio na perna, ré no pé |
| `dual-round` | 80s e 90s | cupê, esportivo | RX-7 FD (duas redondas de freio e lanterna, seta à parte), Corvette (dossiê §13.2: duas redondas por lado) | dois círculos de mesmo diâmetro (1,08 diâmetro entre centros); o de fora freia, o de dentro leva seta (metade de cima) e ré (metade de baixo) |
| `triple-round` | anos 60 a 90 | cupê, sedã grande | Chevrolet Impala (1958 e 1960–65), RX-7 FD de 1996, RX-7 FC de 1989 | três círculos; os dois de fora freiam, o de dentro leva seta e ré |
| `tri-bar` | anos 60 a 80 | cupê, sedã | Ford Mustang (desde 1964; dossiê §13.2) | três barras verticais iguais (lado 1 : 2,2 ou mais); lanterna e freio no alto, seta na base da barra de fora, ré na base da de dentro |
| `slim-strip` | 2010s e 2020s | hatch elétrico, SUV | VW ID.3 | faixa de 30–45 mm de altura e pelo menos 3,5 vezes mais comprida; seta e ré nas pontas, freio no meio, linha fina de LED por trás |
| `full-bar` | 2020s | hatch, sedã, perua, SUV | Porsche 911 (992, 2019), GR Yaris 2024, Hyundai Kona | unidade de canto em cunha (22 mm no encontro com a barra, até 9 cm na ponta) e **uma barra de 18 mm que cruza a tampa**, ligada à tampa e ao seu pivô, sobre a placa (3 cm de folga) e a 1,2 cm da borda da tampa; só em carrocerias com tampa |

**Correção ao dossiê.** O dossiê (§4.1 e §4.2) atribui a barra traseira de largura total ao Porsche 991 (2011). A Wikipedia e a Jalopnik indicam que a barra acesa de ponta a ponta é do 992 (2019): o 991 tinha dois conjuntos de LED com um refletor vermelho no meio ([Wikipedia: Porsche 911 (992)](https://en.wikipedia.org/wiki/Porsche_911_(992)), [Jalopnik](https://www.jalopnik.com/heres-why-the-new-porsche-911-taillight-bar-doesnt-alwa-1845934961/)). O módulo usa o 992. A afirmação do dossiê sobre o Lincoln Mark VIII (1993) como pioneiro da barra traseira não foi reconferida.

## 4. Coerência com a carroceria e a época (sorteio e disponibilidade)

- **Peso por época** (`archetypes.ts`): tricolor domina os anos 80; `dual-round` e `triple-round` ainda aparecem nos 80 e 90; `l-cell` e `slim-strip` nascem nos 2000 e crescem; `full-bar` só a partir dos 2000 (peso 0 antes) e é o mais provável em modernos.
- **Peso por carroceria:** `pillar` ×3 em peruas, ×2,5 em SUVs e ×4 em picapes; as barras e os pares redondos preferem sedã e cupê.
- **Disponibilidade** (`availableWhen` e dica em português): a picape tem a lanterna na parede da caçamba (5–8 cm), então só aceita os estilos antigos, `pillar` e `slim-strip`; `full-bar` exige uma tampa ou porta-malas (não existe na picape). `normalizeCarParameters` troca o estilo por `pillar` ao mudar para picape.
- **Sem lugar para a barra:** se o painel entre a placa e o topo da traseira tiver menos de cerca de 7 cm, a barra some e o aviso `CAR_TAIL_BAR_NO_ROOM` explica; as duas unidades de canto continuam.

## 5. O que ficou de fora e por quê

| Item | Por quê |
| --- | --- |
| Rabetas e lentes "olho de gato" (Impala 1959, Cadillac 1959) | a família não tem época dos anos 50; é detalhe de perfil, não de lanterna |
| Lanterna em C (Volvo XC40) | contorno côncavo; exigiria três células ou recorte não convexo (ADR-12, "Revisar se") |
| Pixel, OLED e seta animada | efeito de luz, não de geometria; os canais já têm a animação de pisca |
| Terceira luz de freio (CHMSL) | outro soquete, no teto ou na tampa; fora do escopo do módulo |
| Luz de chuva da F1 | uma luz central única; o soquete do módulo é por lado |
| Lanterna que sobe pelo pilar até a janela | o soquete termina no topo da carroceria inferior |

## Fontes

[Dossiê](dossie-pesquisa.md) §4.1, §4.2, B.2, C.4 · [The Autopian — padrão tricolor](https://www.theautopian.com/our-daydreaming-designer-discovers-the-missing-late-cold-war-era-default-taillight/) · [Wikipedia: Automotive lighting](https://en.wikipedia.org/wiki/Automotive_lighting) · [Wikipedia: Mazda RX-7](https://en.wikipedia.org/wiki/Mazda_RX-7) · [RX7Club: lanternas FD3S](https://www.rx7club.com/3rd-generation-specific-1993-2002-16/check-out-these-tail-lights-fd3s-334939/) · [CarShopGLOW: FD3S](https://www.carshopglow.com/parts/csg-fd-010/?lg=en) · [Wikipedia: Chevrolet Impala (4ª geração)](https://en.wikipedia.org/wiki/Chevrolet_Impala_(fourth_generation)) · [Impala Forums: história 1958–2011](https://impalaforums.com/resource-center/238822-history-of-the-chevrolet-impala-1958-2011-a.html) · [Ford Mustang: lanternas de três barras (The Mustang Source)](https://themustangsource.com/how-tos/slideshows/8-retro-mustang-features-that-were-so-cool-ford-had-to-bring-them-back-1006825) · [VW Newsroom: ID.3](https://www.volkswagen-newsroom.com/en/the-id3-a-new-era-begins-5327/visionary-design-5329) · [Car Design News: ID.3](https://www.cardesignnews.com/cars/design-review-volkswagen-id3/41835.article) · [TopSpeed: GR Yaris 2024](https://www.topspeed.com/2024-toyota-gr-yaris-tokyo-auto-salon/) · [Henryman: GR Yaris 2026](https://henryman.net/2026/02/08/2026-toyota-gr-yaris-review/) · [Wikipedia: Porsche 911 (992)](https://en.wikipedia.org/wiki/Porsche_911_(992)) · [Jalopnik: barra da 992](https://www.jalopnik.com/heres-why-the-new-porsche-911-taillight-bar-doesnt-alwa-1845934961/) · [Wikipedia: Altezza lights](https://en.wikipedia.org/wiki/Altezza_lights) · [Wikipedia: Volvo 200](https://en.wikipedia.org/wiki/Volvo_200_Series) · [Vland: lanternas do Golf 7 (duas peças)](https://vlandshop.com/product/13-19-volkswagen-golf-7-mk7-mk7-5-vland-taillight-w-sequential-indicator/).
