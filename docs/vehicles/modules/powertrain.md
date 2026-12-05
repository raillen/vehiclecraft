# Módulo `powertrain` (v3)

**v3 (v0.4):** ponteiras com faixa de óxido de têmpera (variante `heat-tint`, porte de GLSL Studies thermal/02). Geometria igual à v2.

Código: `src/model/modules/powertrain.ts` · `src/generators/modules/powertrain.ts`. Decisão: [ADR-03](../../decisoes/adr-03-eletrico-variante.md).

## Escopo

Tipo de motorização e suas partes visíveis de fora: ponteiras de escapamento e tampa de recarga. Motor, bateria, radiador e transmissão não são modelados.

## Schema (`powertrain.*`)

| Chave | Tipo | Opções / limites | Default | Random |
| --- | --- | --- | --- | --- |
| `powertrain.type` | part | combustion, hybrid, electric | combustion | weighted (3 : 1 : 1,5) |
| `powertrain.exhaustLayout` | part | single, dual-side, center-twin | single | weighted; oculto se elétrico |
| `powertrain.exhaustTipDiameterMm` | int | 35–120 (passo 5) | 50 | triangular; oculto se elétrico |

## Derivado

`describePowertrainFeatures(parameters) → { hasExhaust, hasChargePort, needsCoolingIntake }`. Famílias usam para dicas semânticas, nunca para mudar escolhas do usuário.

## Sockets consumidos

- `ExhaustSocket { id, slot: left | center | right, position, direction }`: `single` usa `right`; `dual-side` usa `left` e `right`; `center-twin` usa `center` com duas ponteiras a ±0,7 diâmetro.
- `ChargePortSocket { id, position, normal, up }`: ocupado em `hybrid` e `electric`.

## Geometria e materiais

Ponteira: tubo em torno (pele externa, lábio, furo interno) de 90 mm, orientado pela direção (yaw). Material `metal-dark` (simples) ou `chrome`. Tampa de recarga: retângulo arredondado 120 × 90 mm pintado na cor principal sobre uma fresta escura de 130 × 100 mm. Peças: `powertrain.exhaust` (tag `exhaust`), `powertrain.charge-port.door` e `.seam` (tag `charge-port`).

## Testes exigidos

Elétrico: nenhuma peça `exhaust`, soquetes de escape vazios, tomada ocupada. Combustão: tomada vazia. Preset `car.eletrico-urbano` gera sem erros.

## Mudanças da v2 (ADR-09, ADR-11)

- Novos sockets: `FuelPortSocket` (tampa de combustível na lateral) e `EngineBaySocket` (bloco simples sob o capô aberto).
