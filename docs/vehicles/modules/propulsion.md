# Módulo `propulsion` (proposto, não implementado)

Namespace: `propulsion.*`. Estado: contrato proposto; nenhuma linha de código ainda. Detalhar até o nível de [wheel-set](wheel-set.md) antes de implementar (skill `vehicle-module-authoring`).

## Escopo

Dispositivos de empuxo: hélice náutica, motor de popa, hélice aeronáutica, turbofan/jato, propulsor de foguete, ventilador de hovercraft.

## Referências

Diâmetro e passo de hélice; número de pás (2–6 típico); relação diâmetro/fan de turbofans; tubeira de foguete (razão de expansão). Fontes a citar ao abrir cada família (catálogos de fabricantes e NASA Glenn "Beginner’s Guide to Propulsion").

## Schema proposto

| Chave | Tipo | Opções / limites | Default |
| --- | --- | --- | --- |
| `propulsion.kind` | part | marine-propeller, outboard, air-propeller, turbofan, rocket-nozzle, lift-fan | depende da família |
| `propulsion.bladeCount` | int | 2–8 | 3 |
| `propulsion.diameterMeters` | float | 0,2–4 | família |
| `propulsion.count` | int | 1–8 | 1 |

Toda escolha de parte acima é `type: 'part'` (cards). Limites largos no módulo; cada família estreita por override.

## Sockets

`ThrustSocket { id, origin, direction, maxDiameter, mount: shaft | pod | pylon | nacelle }`.

## Pivôs

`propeller-spin` (rotação contínua no eixo de empuxo); `rudder` quando houver leme acoplado.

## Testes exigidos ao implementar

Composição sem colisão de namespace; overrides só estreitam; isolamento de sub-seed contra os outros módulos da família; ocupação de sockets; pivôs na origem dos nós; LOD0 > LOD1 > LOD2 em triângulos.
