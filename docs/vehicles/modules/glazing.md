# Módulo `glazing` (v3)

**v3 (v0.4):** contornos têm arestas menores que 5 mm podadas uma vez antes do recuo (o quadro mantém o pareamento de vértices) e o vidro cai para o contorno sem recuo quando até 2 mm dobrariam (lascas agudas à frente de um pilar A inclinado). Corrige `GEOM_WINDING_MISMATCH` em sorteios.

Código: `src/model/modules/glazing.ts` · `src/generators/modules/glazing.ts`.

## Escopo

Vidros planos quadriláteros sobre aberturas oferecidas pela família: fundo escuro, vidro tingido e moldura. Sem recorte booleano (ADR-08): o vidro fica 2 mm acima da pintura. Fora do v1: vidro curvo, vidros abertos/abaixados, aberturas com mais de 4 cantos, interior visível.

## Schema (`glazing.*`)

| Chave | Tipo | Opções / limites | Default | Random |
| --- | --- | --- | --- | --- |
| `glazing.tintColor` | color | paleta de tons escuros | #22303a | weighted |
| `glazing.opacity` | float | 0,3–0,95 | 0,55 | triangular |
| `glazing.frameStyle` | part | rubber-black, chrome-trim, body-color, flush | rubber-black | weighted |

## Socket consumido: `ApertureSocket`

`{ id, role: windshield | side | rear | canopy, corners: [4 pontos coplanares em volta do perímetro], normal }`. A ordem pode ser horária ou anti-horária: o módulo projeta os cantos no plano e corrige a orientação pelo `normal`. Cantos **precisam** estar no plano da superfície da família (a família calcula no plano exato; ver ficha do carro).

## Geometria

Por abertura: fundo (`interior-dark`, 1,5 mm), vidro (contorno recuado 60% da moldura, 4 mm de espessura, a 2 mm), moldura (4 trapézios entre contorno e contorno recuado; largura 22 mm borracha, 12 mm cromo, 30 mm cor do carro, 0 faceado). Recuo de polígono convexo por bissetriz (`insetConvexOutline`).

## Materiais e peças

`glazing.backing`, `glazing.glass` (`glass-tinted`, opacidade do schema → `alphaMode: BLEND` no GLB), `glazing.frame` (ausente em `flush`). Tag: `glazing`. Sem pivôs.

## Testes exigidos

Número de aberturas por variante da família (carro: 6 com 3 portas, 8 com 5 portas); isolamento de sub-seed; vidro translúcido exportado com `BLEND`.

## Mudanças da v2 (ADR-09, ADR-11)

- `ApertureSocket` com `corners` de qualquer número de lados (convexo), `attachGroup` e `attachOrigin`: o vidro de uma porta ou tampa vira peça do painel e acompanha o pivô.
- Sem fundo escuro quando a família modela o interior (`darkBacking: false`). Moldura com recuo seguro: se a abertura for pequena demais, usa só o vidro.
