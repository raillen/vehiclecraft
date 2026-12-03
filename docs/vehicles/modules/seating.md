# Módulo `seating` (v1)

Namespace: `seating.*`. Estado: **v1 implementada para carros** (`src/model/modules/seating.ts`, `src/generators/modules/seating.ts`). Layouts de moto, ônibus e barco continuam propostos abaixo.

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

`SeatSocket { id, row, origin, forward, width, depth, maxHeight }`: a família oferece o retângulo livre de cada fila e o módulo não sai dele. Materiais `seat-fabric` e `seat-leather` usam as receitas de textura `fabric` e `leather`.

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

## Pivôs

Sem pivôs no v1 (banco rebatível seria `translation`).

## Testes exigidos ao implementar

Composição sem colisão de namespace; overrides só estreitam; isolamento de sub-seed contra os outros módulos da família; ocupação de sockets; pivôs na origem dos nós; LOD0 > LOD1 > LOD2 em triângulos.
