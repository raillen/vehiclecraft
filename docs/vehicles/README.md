# Catálogo de veículos

[Docs](../README.md) · [Fundação](FOUNDATION.md) · [Módulos](modules/README.md) · [Template](families/TEMPLATE.md) · Decisão: [ADR-06](../decisoes/adr-06-taxonomia-prioridades.md)

Fonte declarativa no código: `src/model/catalog.ts`. Estado de implementação: [ROADMAP](../../ROADMAP.md).

## Regras de taxonomia

- ID = `<categoria>.<família>`; categorias `ground`, `water`, `air`, `space`.
- Mesma anatomia, proporções diferentes → **estilo de carroceria** na mesma família (sedã, SUV, esportivo e picape são `ground.car`).
- Visual → **estilo artístico** (retrofuturista, retrô PS1).
- Trem de força → **variante de módulo** (elétrico, híbrido, hélice vs jato) — [ADR-03](../decisoes/adr-03-eletrico-variante.md).

## Famílias

| Prioridade | ID | Família | Módulos | Ficha |
| --- | --- | --- | --- | --- |
| P0 ✅ | `ground.car` | Carro (hatch; sedã, SUV, esportivo e picape em P1) | wheel-set, lights, glazing, powertrain, seating, chassis, suspension | [detalhada](families/ground.car.md) |
| P1 | `ground.motorcycle` | Moto | wheel-set, lights, powertrain, seating | [esqueleto](families/ground.motorcycle.md) |
| P1 | `ground.bicycle` | Bicicleta | wheel-set, seating | [esqueleto](families/ground.bicycle.md) |
| P1 | `water.boat` | Barco | hull, propulsion, seating | [esqueleto](families/water.boat.md) |
| P2 | `ground.truck` | Caminhão | wheel-set, lights, glazing, powertrain, seating | [esqueleto](families/ground.truck.md) |
| P2 | `ground.bus` | Ônibus | wheel-set, lights, glazing, powertrain, seating | [esqueleto](families/ground.bus.md) |
| P2 | `ground.animal-cart` | Carroça e tração animal | wheel-set, seating | [esqueleto](families/ground.animal-cart.md) |
| P2 | `water.speedboat` | Lancha | hull, propulsion, glazing, lights, seating | [esqueleto](families/water.speedboat.md) |
| P2 | `water.sailboat` | Veleiro | hull, rigging, seating | [esqueleto](families/water.sailboat.md) |
| P2 | `air.plane` | Avião (hélice e jato) | wing-set, propulsion, wheel-set, glazing, lights | [esqueleto](families/air.plane.md) |
| P2 | `air.helicopter` | Helicóptero | rotor-set, glazing, lights, wheel-set | [esqueleto](families/air.helicopter.md) |
| P3 | `ground.hovercraft` | Hovercraft | hull, propulsion, lights, glazing | [esqueleto](families/ground.hovercraft.md) |
| P3 | `water.ship` | Navio | hull, propulsion, lights, glazing | [esqueleto](families/water.ship.md) |
| P3 | `space.starship` | Nave espacial | wing-set, propulsion, glazing, lights | [esqueleto](families/space.starship.md) |

## Matriz de reuso de módulos

| Módulo | Famílias que usam | Contagem |
| --- | --- | --- |
| wheel-set | car, motorcycle, bicycle, truck, bus, animal-cart, plane, helicopter | 8 |
| lights | car, motorcycle, truck, bus, hovercraft, speedboat, ship, plane, helicopter, starship | 10 |
| glazing | car, truck, bus, hovercraft, speedboat, ship, plane, helicopter, starship | 9 |
| powertrain | car, motorcycle, truck, bus | 4 |
| seating | car, motorcycle, bicycle, truck, bus, animal-cart, boat, speedboat, sailboat | 9 |
| hull | hovercraft, boat, speedboat, sailboat, ship | 5 |
| propulsion | hovercraft, boat, speedboat, ship, plane, starship | 6 |
| wing-set | plane, starship | 2 |
| rotor-set | helicopter | 1 |
| rigging | sailboat | 1 |
| chassis | car (implementado v1, [ADR-20](../decisoes/adr-20-fisica-por-carro.md)) | 1 |
| suspension | car (implementado v1, [ADR-20](../decisoes/adr-20-fisica-por-carro.md)) | 1 |
