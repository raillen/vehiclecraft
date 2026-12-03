# Pesquisa — hatches reais, épocas, escolas de design e como modelar

[Docs](../README.md) · [Referências gerais](vehicle-references.md) · [ground.car](../vehicles/families/ground.car.md)

Pesquisa de 03/12/2026 sobre por que os hatches gerados não parecem carros reais e como corrigir. Estado: **proposta aguardando decisão do mantenedor** (muda o caminho de arquitetura da família; ver §5).

## 1. Diagnóstico do que existe hoje

Medi os presets de hatch e perua com `computeCarLayout` e comparei com carros reais (§2).

| Preset | C × L × A × E (m) | E/C | A/L | Vidro (altura da cabine ÷ altura total) | Capô (% do C) | Teto (% do C) | Traseira atrás do teto (% do C) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Popular clássico | 3,65 × 1,55 × 1,42 × 2,36 | 0,647 | 0,916 | 40% | 23% | 53% | 5% |
| Compacto moderno | 4,26 × 1,79 × 1,47 × 2,63 | 0,617 | 0,821 | 35% | 24% | 39% | 16% |
| Hot hatch | 4,00 × 1,80 × 1,42 × 2,55 | 0,637 | 0,789 | 39% | 23% | 33% | 18% |
| Elétrico urbano | 3,95 × 1,76 × 1,55 × 2,60 | 0,658 | 0,881 | 40% | 20% | 46% | 10% |

**O que está certo:** as medidas externas (entre-eixos ÷ comprimento e altura ÷ largura) caem dentro da faixa real (§2). O problema não é o tamanho.

**O que está errado (visto nas capturas):**

1. **Os quatro parecem a mesma perua pequena.** A forma muda pouco entre "quadrado", "moderno" e "esportivo": só variam alguns números (inclinação do para-brisa, ângulo traseiro, cintura). Falta *linguagem de desenho*.
2. **Perfil lateral com poucos graus de liberdade.** O gerador controla: inclinação do para-brisa, cintura, um ângulo da traseira e uma fração vertical. Não controla a inclinação do capô, a altura do nariz, a curvatura do teto, a linha de cintura subindo para trás (cunha), a altura da traseira nem a coluna C separada da tampa.
3. **Frente e traseira genéricas.** O nariz é uma laje com cantos arredondados; para-choque, grade e faróis mudam de forma, mas não de *proporção* por escola/época.
4. **Sem escola.** Europeu quadrado, europeu arredondado, japonês compacto, japonês alto (kei/monospace) e esportivo baixo são formas diferentes, não o mesmo carro com números diferentes.

Não consegui verificar a **altura da linha de cintura** dos carros reais (nenhuma fonte textual consultada traz o número). Nossos presets têm cintura em 0,85–0,98 m, ou seja, vidro de 35–40% da altura total; a cifra real precisa ser medida em desenhos técnicos (§6) antes de qualquer ajuste.

## 2. Dados reais (medidas publicadas)

| Carro (ano) | Escola | C × L × A (mm) | Entre-eixos | E/C | A/L | Fonte |
| --- | --- | --- | --- | --- | --- | --- |
| Renault 5 (1972) | França, 70s, traseira muito inclinada | 3521 × 1525 × 1410 | 2419 | 0,687 | 0,925 | [Wikipedia](https://en.wikipedia.org/wiki/Renault_5) |
| Honda Civic 1ª ger. (1972) | Japão, compacto | 3405–3560 × 1505 × 1325–1330 | 2200 | 0,62–0,65 | 0,88 | [Wikipedia](https://en.wikipedia.org/wiki/Honda_Civic_(first_generation)) |
| VW Golf Mk1 (1974) | Itália/Alemanha, "origami" de Giugiaro | 3705 × 1610 × 1395 | 2400 | 0,648 | 0,866 | [Wikipedia](https://en.wikipedia.org/wiki/Volkswagen_Golf_Mk1) |
| Nissan Micra K10 (1982) | Japão, caixa | 3785 × 1560 × 1395 | 2300 | 0,608 | 0,894 | [Wikipedia](https://en.wikipedia.org/wiki/Nissan_Micra) |
| Peugeot 205 (1983) | França, caixa suavizada | 3705 × 1562–1572 × 1350–1376 | 2420 | 0,653 | 0,864 | [Wikipedia](https://en.wikipedia.org/wiki/Peugeot_205) |
| Fiat Uno (1983) | Itália, "corpo alto e quadrado", traseira Kamm, Cd 0,34 | 3645–3689 × 1549–1562 × 1405–1422 | 2362 | 0,64 | 0,90 | [Wikipedia](https://en.wikipedia.org/wiki/Fiat_Uno) |
| Honda CR-X (1984) | Japão, esportivo baixo, traseira Kamm | 3675 × 1625 × 1290 | 2200 | 0,599 | 0,794 | [Wikipedia](https://en.wikipedia.org/wiki/Honda_CR-X) |
| Nissan Micra K11 (1992) | Japão, arredondado | 3695–3746 × 1585–1595 × 1430–1440 | 2360 | 0,639 | 0,902 | [Wikipedia](https://en.wikipedia.org/wiki/Nissan_Micra) |
| Honda Civic EG hatch (1992) | Japão, aerodinâmico e baixo | 4069 × 1699 × 1288 | 2576 | 0,633 | 0,758 | [Wikipedia](https://en.wikipedia.org/wiki/Honda_Civic_(fifth_generation)) |
| VW Golf Mk4 (1997) | Alemanha, arredondado | 4148 × 1735 × 1440 | 2512 | 0,606 | 0,830 | [Wikipedia](https://en.wikipedia.org/wiki/Volkswagen_Golf_Mk4) |
| Honda Fit 3ª ger. (2013) | Japão, monovolume ("one-box") | 3955–4100 × 1695 × 1525–1550 | 2530 | 0,62–0,64 | 0,90–0,91 | [Wikipedia](https://en.wikipedia.org/wiki/Honda_Fit) |
| VW Golf Mk7 (2012) | Alemanha, vincos e faróis finos | 4255–4280 × 1791–1799 × 1435–1514 | 2619–2637 | 0,62 | 0,80–0,84 | [Wikipedia](https://en.wikipedia.org/wiki/Volkswagen_Golf_Mk7) |
| Limite kei (Japão, desde 1998) | Japão, "caixa alta" por regra de tamanho | ≤ 3400 × 1480 × 2000 | — | — | até 1,35 | [Autonergy](https://www.autonergy.co/articles/japan-kei-car-segment-explained), [HotCars](https://www.hotcars.com/this-is-what-you-need-to-know-about-kei-cars/) |

Faixas observadas nos carros reais acima: **entre-eixos/comprimento 0,60–0,69**, **altura/largura 0,76–0,93** (esportivos baixos no início; monovolume, Renault 5 e Uno no topo; o kei fica fora da faixa, com até 1,35). Nossos presets ficam dentro dessas faixas.

## 3. Escolas e épocas (o que muda de verdade)

Resumo de fontes ([hatchback101](https://www.hatchback101.com/history-of-hatchback-cars/) via busca, [Wikipedia — Hatchback](https://en.wikipedia.org/wiki/Hatchback), [Classics World](https://classicsworld.co.uk/history/a-brief-history-of-retro-car-design/)); as descrições por década são visões gerais e podem simplificar.

| Época | Vocabulário | Exemplos |
| --- | --- | --- |
| 1970–85 | caixa de arestas vivas, planos retos ("origami"), faróis redondos ou retangulares, para-choques finos ou de plástico não pintado | Golf Mk1, Uno, Micra K10 |
| 1985–95 | caixa suavizada, vidros nivelados, traseira Kamm, aerodinâmica começa a mandar | 205, CR-X, Civic EG |
| 1995–2005 | superfícies arredondadas, teto em arco, faróis integrados às colunas | Golf Mk4, Micra K11/K12 |
| 2005–2015 | formas fluidas, depois vincos e linhas de caráter marcadas | Golf Mk7 |
| 2015+ | cintura alta, vidro fino, grade grande, faróis estreitos | hatches atuais |

Escolas independentes da época:

- **Europeu quadrado (Giugiaro, 70s–80s):** teto longo e plano, traseira quase vertical, vidro alto, volume único.
- **Francês (R5, 205):** traseira bem inclinada, linha de cintura subindo, frente curta.
- **Japonês compacto:** entre-eixos longo no fim da carroceria (rodas nos cantos), balanços curtos.
- **Japonês esportivo baixo (CR-X, Civic EG):** altura/largura ≈ 0,76–0,80, traseira Kamm cortada, para-brisa muito deitado.
- **Japonês alto (kei, Fit):** caixa dentro de limite de comprimento e largura; altura alta e teto reto. A regra kei força: máx. 3,40 × 1,48 × 2,00 m, e os projetistas "adicionam altura".
- **Hatch longo "liftback":** tampa mais deitada que gira para cima (definição em [Wikipedia — Hatchback](https://en.wikipedia.org/wiki/Hatchback)).

## 4. Chassi e plataforma

O que importa para a **aparência** é o *empacotamento*, não o chassi em si:

- tração dianteira transversal (Simca 1100, Golf, Civic) libera o porta-malas e permite capô curto e entre-eixos longo ([Wikipedia — Hatchback](https://en.wikipedia.org/wiki/Hatchback));
- os segmentos crescem com o tempo: o primeiro Audi A1 (2010) tinha o tamanho de um Golf Mk2 dos anos 80 ([Wikipedia — Polo Mk2/Audi 50 e Golf Mk2](https://en.wikipedia.org/wiki/Volkswagen_Golf_Mk2)). Por isso **época** altera as faixas de tamanho.
- monobloco (todos os acima): o chassi não aparece; basta o assoalho com caixas de roda, que já existe.

Chassi em escada, carroceria sobre chassi e suspensão visível só importam para picape e jipe (fora deste pedido).

## 5. Três caminhos e recomendação

Precisa de decisão do mantenedor porque condiciona o resto da família.

| | A. Presets de ~12 carros de referência | B. Regras por escola e época | C. Híbrido: arquétipos medidos + parâmetros de forma |
| --- | --- | --- | --- |
| Ideia | cada carro vira um preset com todas as medidas copiadas | tabelas de faixas por escola/época sorteiam parâmetros (já existe para carroceria × época, ADR-10) | cada escola/época é um **arquétipo**: pontos-chave do perfil lateral e da planta + vocabulário; presets "inspirados em" usam arquétipos; sorteio interpola dentro do arquétipo |
| Acerta a aparência de um carro conhecido | sim, só nesses carros | não garante | sim, nos arquétipos |
| Variedade | só 12 | alta, mas incoerente se faltar graus de liberdade | alta e coerente |
| Custo | baixo, **mas o gerador atual não consegue reproduzir as formas** (§1, item 2) | baixo | médio: exige novos graus de liberdade no perfil |
| Risco | cópia de design registrado se o nome/forma for exata | parece "mesmo carro com números diferentes" (problema de hoje) | preset descrito como "proporções de X", sem logotipo nem nome do modelo no rótulo |
| Reuso por outras famílias | nenhum | pouco | alto (sedã, perua, SUV usam o mesmo mecanismo) |

**Recomendação: C, em duas etapas.**

1. **Graus de liberdade no perfil** (sem isso nenhum caminho funciona): inclinação do capô, altura do nariz, curvatura do teto (coroa), cintura com inclinação (cunha), altura e corte da traseira, coluna C com ângulo próprio, raio dos cantos por escola, forma do arco de roda.
2. **Arquétipos medidos** em `src/model/families/ground/car/archetypes/` (um arquivo por escola: europeu-quadrado-70s, francês-70s, japonês-compacto-80s, japonês-esportivo-90s, japonês-redondo-90s, europeu-redondo-2000, europeu-vincos-2010, kei-alto, monovolume), cada um com: faixas de medidas, pontos do perfil, vocabulário (faróis, grade, para-choque, retrovisor) e pesos. Os presets de hatch passam a ser instâncias deles; o sorteio escolhe um arquétipo e variação dentro dele.

Vantagem: segue o que a pesquisa mostrou (as medidas externas já estão certas; falta a *forma*), cabe nos ADR-01 (camadas) e ADR-10 (sorteio coerente) e não copia nenhum carro.

## 6. O que ainda não sei (e como resolver)

- **Altura da cintura e altura do vidro** dos carros reais: medir em desenhos técnicos (ex.: [dimensions.com](https://www.dimensions.com/element/toyota-corolla-hatchback-e210) tem vistas laterais) antes de fixar os números dos arquétipos.
- Ângulos de para-brisa e de tampa dos carros listados: mesmo método.
- Dimensões do Fit de 1ª e 2ª geração, Micra K12 em detalhe e hatches atuais: as páginas consultadas não trazem tudo.
- Nenhuma fonte pública consultada define as proporções de cabine em números; os arquétipos terão que ser derivados de medição em desenho, e confirmados contra a sua avaliação visual.

## Fontes

[Renault 5](https://en.wikipedia.org/wiki/Renault_5) · [Peugeot 205](https://en.wikipedia.org/wiki/Peugeot_205) · [Honda Civic (1ª)](https://en.wikipedia.org/wiki/Honda_Civic_(first_generation)) · [Honda Civic (5ª)](https://en.wikipedia.org/wiki/Honda_Civic_(fifth_generation)) · [Golf Mk1](https://en.wikipedia.org/wiki/Volkswagen_Golf_Mk1) · [Golf Mk2](https://en.wikipedia.org/wiki/Volkswagen_Golf_Mk2) · [Golf Mk4](https://en.wikipedia.org/wiki/Volkswagen_Golf_Mk4) · [Golf Mk7](https://en.wikipedia.org/wiki/Volkswagen_Golf_Mk7) · [Fiat Uno](https://en.wikipedia.org/wiki/Fiat_Uno) · [Nissan Micra](https://en.wikipedia.org/wiki/Nissan_Micra) · [Honda CR-X](https://en.wikipedia.org/wiki/Honda_CR-X) · [Honda Fit](https://en.wikipedia.org/wiki/Honda_Fit) · [Hatchback](https://en.wikipedia.org/wiki/Hatchback) · [Simca 1100](https://en.wikipedia.org/wiki/Simca_1100) · [Autonergy — kei](https://www.autonergy.co/articles/japan-kei-car-segment-explained) · [HotCars — kei](https://www.hotcars.com/this-is-what-you-need-to-know-about-kei-cars/) · [hatchback101](https://www.hatchback101.com/history-of-hatchback-cars/) · [Classics World](https://classicsworld.co.uk/history/a-brief-history-of-retro-car-design/) · [Greenhouse (car)](https://en.wikipedia.org/wiki/Greenhouse_(car))
