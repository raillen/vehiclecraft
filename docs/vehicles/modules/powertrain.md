# Módulo `powertrain` (v4)

**v4:** ponteiras com lábio enrolado e parede com espessura, mais um tubo interno escuro recuado visível pela boca (peça nova `powertrain.exhaust.bore`, slot `exhaust-bore`, preset `interior-dark`). Sem parâmetros novos; o bump de versão muda as sementes de textura do módulo (hashes de material de todas as peças `powertrain.*`).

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

Ponteira (v4): duas peças. `powertrain.exhaust` (casco, `metal-dark` no `single`, `chrome` nos demais, variante `heat-tint`): barril, colar, parede e lábio enrolado em meia-cana (raio ~11% do diâmetro, 8 passos no LOD0, 2 no LOD1, degrau reto no LOD2). `powertrain.exhaust.bore` (tag `exhaust`, slot `exhaust-bore`, `interior-dark`): tubo interno recuado com fundo quase fechado, para a boca não parecer oca. Formato por layout, só pela geometria: `single` redonda; `dual-side` com boca chanfrada; `center-twin` oval (mais larga que alta); `quad-sport` com lábio mais fino e degrau menor; `jdm-angled` maior, lábio grosso, corte inclinado (yaw/pitch). Segmentos: 32 no LOD0, base 20 nos demais. A orientação continua pela direção do soquete (yaw). Tampa de recarga: retângulo arredondado 120 × 90 mm pintado na cor principal sobre uma fresta escura de 130 × 100 mm. Peças: `powertrain.exhaust` e `powertrain.exhaust.bore` (tag `exhaust`), `powertrain.charge-port.door` e `.seam` (tag `charge-port`).

## Testes exigidos

Elétrico: nenhuma peça `exhaust`, soquetes de escape vazios, tomada ocupada. Combustão: tomada vazia. Preset `car.eletrico-urbano` gera sem erros.

## Mudanças da v2 (ADR-09, ADR-11)

- Novos sockets: `FuelPortSocket` (tampa de combustível na lateral) e `EngineBaySocket` (bloco simples sob o capô aberto).
