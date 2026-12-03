# ADR-06 — Taxonomia de famílias e prioridades P0–P3

- **Status:** provisória (decisão de produto; aguarda o mantenedor)
- **Revisar se:** o mantenedor reordenar o catálogo ou uma família P2 bloquear outra.

## Decisão

IDs no padrão do PropCraft: `<categoria>.<família>`, categorias `ground`, `water`, `air`, `space`. Sub-tipos com a mesma anatomia são **estilos de carroceria** dentro da família (sedã, SUV, esportivo e picape são `car.bodyStyle` futuros de `ground.car`), não famílias. Retrofuturista é estilo artístico; elétrico é variante de `powertrain` (ADR-03).

Critério de prioridade, nesta ordem: (1) reuso de módulos já entregues, (2) complexidade geométrica nova, (3) valor para o mantenedor (variedade visual por esforço).

| Prioridade | Família | Módulos | Justificativa |
| --- | --- | --- | --- |
| P0 | `ground.car` (hatch) | wheel-set, lights, glazing, powertrain | Prova os 4 módulos e o motor de loft; maior valor. |
| P1 | `ground.car` (sedã, SUV, esportivo, picape) | mesmos | Só perfis novos de carroceria. |
| P1 | `ground.motorcycle` | wheel-set, lights, powertrain, seating | Reusa 3 módulos; exige quadro tubular (sweep). |
| P1 | `ground.bicycle` | wheel-set, seating | Aro raiado fino é variação do wheel-set; quadro tubular compartilhado com a moto. |
| P1 | `water.boat` | hull, propulsion, seating | Abre o módulo `hull`, base de toda a categoria aquática. |
| P2 | `ground.truck`, `ground.bus` | wheel-set (eixos múltiplos, rodado duplo), lights, glazing, powertrain, seating | Reuso alto, mas exigem eixos N e cabine/carroceria segmentada. |
| P2 | `ground.animal-cart` | wheel-set (aro de madeira), seating | Reuso alto; o animal fica fora (não é veículo). |
| P2 | `water.speedboat`, `water.sailboat` | hull + propulsion/rigging | Dependem de `hull` entregue no P1. |
| P2 | `air.plane`, `air.helicopter` | wing-set/rotor-set, propulsion, wheel-set (trem), glazing, lights | Módulos novos grandes. |
| P3 | `ground.hovercraft`, `water.ship`, `space.starship` | hull/wing-set/propulsion | Composição dos módulos anteriores com anatomia própria; menor valor imediato. |

Fichas: [catálogo](../vehicles/README.md).
