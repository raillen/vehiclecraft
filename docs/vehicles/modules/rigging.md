# Módulo `rigging` (proposto, não implementado)

Namespace: `rigging.*`. Estado: contrato proposto; nenhuma linha de código ainda. Detalhar até o nível de [wheel-set](wheel-set.md) antes de implementar (skill `vehicle-module-authoring`).

## Escopo

Mastro, retranca, velas e estais de veleiros.

## Referências

Tipos de armação (sloop, ketch, cat) e proporção de velas (I, J, P, E) de guias de vela; fontes a citar ao abrir water.sailboat.

## Schema proposto

| Chave | Tipo | Opções / limites | Default |
| --- | --- | --- | --- |
| `rigging.rig` | part | cat, sloop, cutter, ketch | sloop |
| `rigging.mastHeightRatio` | float | 0,8–1,6 (× comprimento) | 1,2 |
| `rigging.sailCloth` | part | dacron, laminate, canvas | dacron |
| `rigging.reefLevel` | int | 0–3 | 0 |

Toda escolha de parte acima é `type: 'part'` (cards). Limites largos no módulo; cada família estreita por override.

## Sockets

`MastStepSocket { id, origin, up }`, `ChainplateSocket[]`.

## Pivôs

`boom-swing` (rotação do retranca) — papel a acrescentar ao contrato `PivotRole` quando implementado.

## Testes exigidos ao implementar

Composição sem colisão de namespace; overrides só estreitam; isolamento de sub-seed contra os outros módulos da família; ocupação de sockets; pivôs na origem dos nós; LOD0 > LOD1 > LOD2 em triângulos.
