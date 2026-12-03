# Módulo `wing-set` (proposto, não implementado)

Namespace: `wings.*`. Estado: contrato proposto; nenhuma linha de código ainda. Detalhar até o nível de [wheel-set](wheel-set.md) antes de implementar (skill `vehicle-module-authoring`).

## Escopo

Asas, empenagem e superfícies de controle; também aletas de naves.

## Referências

Perfis NACA de 4 dígitos (equação da espessura publicada no NACA Report 460, 1933); alongamento, enflechamento e afilamento de manuais de projeto de aeronaves (Raymer, *Aircraft Design: A Conceptual Approach*). A confirmar ao abrir air.plane.

## Schema proposto

| Chave | Tipo | Opções / limites | Default |
| --- | --- | --- | --- |
| `wings.planform` | part | rectangular, tapered, swept, delta, elliptical | tapered |
| `wings.spanMeters` | float | 1–80 | família |
| `wings.aspectRatio` | float | 2–20 | 8 |
| `wings.sweepDegrees` | float | 0–60 | 0 |
| `wings.airfoilThickness` | float | 0,06–0,2 | 0,12 |
| `wings.mount` | part | low, mid, high | low |
| `wings.tail` | part | conventional, t-tail, v-tail, none | conventional |

Toda escolha de parte acima é `type: 'part'` (cards). Limites largos no módulo; cada família estreita por override.

## Sockets

`WingRootSocket { id, origin, chordAxis, spanAxis, maxRootChord }`; oferece `EngineMountSocket` para `propulsion` e `GearSocket` para `wheel-set`.

## Pivôs

`aileron`, `rudder`; flaps e profundor previstos.

## Testes exigidos ao implementar

Composição sem colisão de namespace; overrides só estreitam; isolamento de sub-seed contra os outros módulos da família; ocupação de sockets; pivôs na origem dos nós; LOD0 > LOD1 > LOD2 em triângulos.
