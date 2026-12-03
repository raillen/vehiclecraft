# Módulo `hull` (proposto, não implementado)

Namespace: `hull.*`. Estado: contrato proposto; nenhuma linha de código ainda. Detalhar até o nível de [wheel-set](wheel-set.md) antes de implementar (skill `vehicle-module-authoring`).

## Escopo

Casco de embarcação gerado por seções (mesmo motor de loft da carroceria), com linha d’água, convés e borda livre.

## Referências

Coeficientes de forma de casco (bloco C_B, prismático C_P, seção mestra C_M) e relação comprimento/boca de textos de arquitetura naval (ex.: *Principles of Naval Architecture*, SNAME). Valores típicos a confirmar ao abrir water.boat.

## Schema proposto

| Chave | Tipo | Opções / limites | Default |
| --- | --- | --- | --- |
| `hull.form` | part | flat-bottom, round-bilge, deep-v, catamaran | round-bilge |
| `hull.lengthMeters` | float | 2–400 (família estreita) | 5 |
| `hull.beamRatio` | float | 0,15–0,5 (boca/comprimento) | 0,33 |
| `hull.deadriseDegrees` | float | 0–25 | 12 |
| `hull.freeboardMeters` | float | 0,2–20 | 0,6 |
| `hull.sheerCurve` | float | 0–1 | 0,4 |

Toda escolha de parte acima é `type: 'part'` (cards). Limites largos no módulo; cada família estreita por override.

## Sockets

Oferece (não consome) sockets para outros módulos: `DeckSocket`, `TransomSocket`, `WaterlineRecord`. Consome `HullStationsInput` da família (perfil longitudinal opcional).

## Pivôs

Sem pivôs; leme e motor de popa pertencem a `propulsion`.

## Testes exigidos ao implementar

Composição sem colisão de namespace; overrides só estreitam; isolamento de sub-seed contra os outros módulos da família; ocupação de sockets; pivôs na origem dos nós; LOD0 > LOD1 > LOD2 em triângulos.
