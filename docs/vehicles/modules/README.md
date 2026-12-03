# Módulos de capacidade

[Fundação](../FOUNDATION.md) · [Catálogo](../README.md)

Um módulo é a camada 2 do ADR-01: schema com namespace próprio, tipos de socket, valores derivados puros e um builder de geometria. Ele **não conhece famílias**: recebe só parâmetros, contexto de build e sockets.

| Módulo | Namespace | Estado | Consumidores (atuais → previstos) | Ficha |
| --- | --- | --- | --- | --- |
| `wheel-set` | `wheels.*` | implementado v2 | ground.car → moto, bicicleta, caminhão, ônibus, carroça, trem de pouso | [wheel-set](wheel-set.md) |
| `lights` | `lights.*` | implementado v2 | ground.car → todos com faróis/luzes de navegação | [lights](lights.md) |
| `glazing` | `glazing.*` | implementado v2 | ground.car → caminhão, ônibus, lancha, avião, helicóptero, nave | [glazing](glazing.md) |
| `powertrain` | `powertrain.*` | implementado v2 | ground.car → moto, caminhão, ônibus, barcos | [powertrain](powertrain.md) |
| `seating` | `seating.*` | implementado v1 (carro) | ground.car → moto, bicicleta, carroça, barco, ônibus | [seating](seating.md) |
| `hull` | `hull.*` | proposto | barcos, navio, hovercraft | [hull](hull.md) |
| `propulsion` | `propulsion.*` | proposto | barco, lancha, avião, navio, hovercraft, nave | [propulsion](propulsion.md) |
| `wing-set` | `wings.*` | proposto | avião, nave | [wing-set](wing-set.md) |
| `rotor-set` | `rotors.*` | proposto | helicóptero | [rotor-set](rotor-set.md) |
| `rigging` | `rigging.*` | proposto | veleiro | [rigging](rigging.md) |

Template de ficha de módulo: escopo · referências · schema (chave, tipo, limites, default, randomização) · sockets consumidos · valores derivados · geometria por LOD · materiais · pivôs · peças e tags · testes exigidos. Procedimento: skill `.agents/skills/vehicle-module-authoring`.
