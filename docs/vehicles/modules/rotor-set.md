# Módulo `rotor-set` (proposto, não implementado)

Namespace: `rotors.*`. Estado: contrato proposto; nenhuma linha de código ainda. Detalhar até o nível de [wheel-set](wheel-set.md) antes de implementar (skill `vehicle-module-authoring`).

## Escopo

Rotor principal e rotor de cauda (ou fenestron) de helicópteros.

## Referências

Número de pás e diâmetro de rotores de helicópteros leves (ex.: Robinson R22: 2 pás, ~7,7 m) — dado a verificar no manual do fabricante.

## Schema proposto

| Chave | Tipo | Opções / limites | Default |
| --- | --- | --- | --- |
| `rotors.mainBlades` | int | 2–7 | 3 |
| `rotors.mainDiameterMeters` | float | 4–25 | família |
| `rotors.tail` | part | conventional, fenestron, notar | conventional |
| `rotors.hub` | part | teetering, articulated, rigid | articulated |

Toda escolha de parte acima é `type: 'part'` (cards). Limites largos no módulo; cada família estreita por override.

## Sockets

`MastSocket { id, origin, axis, maxDiameter }`, `TailRotorSocket { id, origin, axis, maxDiameter }`.

## Pivôs

`rotor-spin` para cada rotor.

## Testes exigidos ao implementar

Composição sem colisão de namespace; overrides só estreitam; isolamento de sub-seed contra os outros módulos da família; ocupação de sockets; pivôs na origem dos nós; LOD0 > LOD1 > LOD2 em triângulos.
