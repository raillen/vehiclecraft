# Módulo `seating` (v2)

**v2 (plano 3.4, 1ª fatia):** `seating.hPointHeightMm` (0 = automático, 380–1100) posiciona o assento pelo ponto H (quadril): o chão do assento fica em `H − topo da almofada + 5 cm`. O piso e a almofada são resolvidos juntos (`seatFloorUnderRoof`), então o ponto H fica exato mesmo sob teto baixo. A família avisa `CAR_HEADROOM` (warning, quadril + 0,89 m acima do teto), `CAR_STEERING_REACH` (warning, volante preso ao painel a menos de 280 mm ou mais de 620 mm acima do quadril) e `CAR_HPOINT_CLASS` (info, fora da faixa da carroceria: sedã/hatch 500–580, SUV 650–780, picape 850–1.050 mm; dossiê B.4). Limite conhecido: figura única de adulto médio, sem o headroom efetivo SAE J1100 H61. Teste: `tests/seating-hpoint.test.ts`.

Namespace: `seating.*`. Estado: **v2 implementada para carros** (`src/model/modules/seating.ts`, `src/generators/modules/seating.ts`). Layouts de moto, ônibus e barco continuam propostos abaixo.

## Escopo

Assentos, selins e bancos de passageiros; volume interno mínimo que permite trocar o "fundo escuro" dos vidros por um interior visível.

## Referências

SAE J1100 (dimensões de interior, ponto H) e ISO 3958 (alcance do motorista) são as referências a consultar ao abrir a família; nenhuma foi lida nesta sessão.

## Schema implementado (v1, carro)

| Chave | Tipo | Opções | Default |
| --- | --- | --- | --- |
| `seating.frontStyle` | part | `bucket`, `sport`, `bench` | `bucket` |
| `seating.upholstery` | part | `fabric`, `leather`, `vinyl` | `fabric` |
| `seating.color` | color | — | trim da paleta |

`SeatSocket { id, row, origin, forward, width, depth, maxHeight }`: a família oferece o retângulo livre de cada fila e o módulo não passa da largura oferecida. O encosto reclinado sai do retângulo para trás (0,43 m atrás do centro da almofada), então a família estreita a fila traseira quando ele alcança a caixa de roda. Materiais `seat-fabric` e `seat-leather` usam as receitas de textura `fabric` e `leather`.

## Schema proposto (demais famílias)

| Chave | Tipo | Opções / limites | Default |
| --- | --- | --- | --- |
| `seating.layout` | part | single-saddle, tandem-saddle, bench, bucket-row, bus-rows | depende da família |
| `seating.rowCount` | int | 1–20 | 2 |
| `seating.upholstery` | part | fabric, leather, vinyl, wood-slat | fabric |
| `seating.color` | color | — | trim da paleta |

Toda escolha de parte acima é `type: 'part'` (cards). Limites largos no módulo; cada família estreita por override.

## Sockets

`SeatSocket { id, origin, forward, width, depth, maxHeight, kind: saddle | seat | bench }` — a família oferece o retângulo de piso livre; o módulo nunca invade fora dele.

**Alcance do encosto.** O encosto e o apoio de cabeça de um banco dianteiro (concha, esportivo ou inteiriço) chegam até 0,47 m atrás do centro da almofada (`depth` 0,52). A família usa esse alcance (`FRONT_SEAT_BACK_REACH`) para guardar algo atrás dos bancos, como a capota recolhida do conversível ([ground.car §4.6](../families/ground.car.md)); `tests/roof-types.test.ts` confere o número contra a geometria real.

## Pivôs

Sem pivôs no v1 (banco rebatível seria `translation`).

## Testes exigidos ao implementar

Composição sem colisão de namespace; overrides só estreitam; isolamento de sub-seed contra os outros módulos da família; ocupação de sockets; pivôs na origem dos nós; LOD0 > LOD1 > LOD2 em triângulos.
