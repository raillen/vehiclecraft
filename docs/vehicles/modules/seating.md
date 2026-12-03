# Módulo `seating` (proposto, não implementado)

Namespace: `seating.*`. Estado: contrato proposto; nenhuma linha de código ainda. Detalhar até o nível de [wheel-set](wheel-set.md) antes de implementar (skill `vehicle-module-authoring`).

## Escopo

Assentos, selins e bancos de passageiros; volume interno mínimo que permite trocar o "fundo escuro" dos vidros por um interior visível.

## Referências

SAE J1100 (dimensões de interior, ponto H) e ISO 3958 (alcance do motorista) são as referências a consultar ao abrir a família; nenhuma foi lida nesta sessão.

## Schema proposto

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
