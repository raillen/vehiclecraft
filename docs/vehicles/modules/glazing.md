# Módulo `glazing` (v5)

**v5:** a moldura principal ganha a mesma guarda do selo — anel com face dobrada (`hasFoldedFaces`) é descartado em vez de emitido — e o recuo só é aceito quando cada aresta recuada mantém a direção da aresta do contorno com cosseno acima de 0,5 (`keepsShape`); antes, um recuo que colapsava uma aresta de canto agudo (cosseno 0,29 numa lâmina de vidro de porta dianteira a ~20°) passava e dobrava o anel (`GEOM_WINDING_MISMATCH`, semente `rand-35`). Sem mudança para os 29 presets; muda a semente dos materiais pela versão.

**v4 (Fase 3 — molduras e vedações):** a moldura deixa de ser uma tira plana de 4 trapézios e vira uma **borracha de vedação arredondada** em volta de cada vidro (para-brisa, vidro traseiro e laterais). É um anel entre o contorno da abertura e o contorno recuado, com seção em arco (borda enterrada na pintura, crista suave, lábio baixo encostado no vidro); as normais são suavizadas para a borracha "redonda" pegar luz. O vidro continua assentado dentro da moldura, sem fresta: o lábio termina logo acima da face do vidro (+1 mm nas abertura planas, +1,5 mm nas de coroa; em `canopy` o anel sobe 5 mm junto com o vidro). Sem parâmetros novos nem mudança de schema; muda só a geometria (e a semente dos materiais, por causa da versão).

- Crista (m sobre o plano): borracha 8 mm, cromo 5,5 mm, cor do carro 6,5 mm, faceado 3 mm (+0,5 mm nas aberturas curvas).
- Perfil por LOD: LOD0 9 amostras na seção; LOD1 4; LOD2 2 (um chanfro). Mais leve que o v3 em LOD1/LOD2; o detalhe extra mora no LOD0.
- **Vedação** (`glazing.<chave>.seal`, slot `glass-seal`, borracha preta `#0c0d10`): só em `chrome-trim` e `body-color`, LOD ≤ 1. Faixa baixa que passa 6 mm da borda interna do friso, para o cromo/pintura não parecer colado direto no vidro. Se o recuo dobrar um canto curto, a vedação daquela abertura é descartada (o anel principal fica).
- Para-brisa e vidro traseiro curvos usam o mesmo anel (laços de cantos pareados; pilares laterais ficam mais largos que topo/base).
- Estilos preservados: `rubber-black`, `chrome-trim`, `body-color`, `flush`.
- **Fora do escopo:** acabamento preto da coluna B (o módulo só desenha aberturas, não a região entre elas).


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

Por abertura: fundo (`interior-dark`, 1,5 mm), vidro (contorno recuado 60% da moldura, 4 mm de espessura, a 2 mm), moldura (v3: 4 trapézios; v4: anel arredondado entre contorno e contorno recuado; largura 22 mm borracha, 12 mm cromo, 30 mm cor do carro, 0 faceado). Recuo de polígono convexo por bissetriz (`insetConvexOutline`).

## Materiais e peças

`glazing.backing`, `glazing.glass` (`glass-tinted`, opacidade do schema → `alphaMode: BLEND` no GLB), `glazing.frame` (ausente em `flush`), `glazing.<chave>.seal` (v4; só `chrome-trim`/`body-color`, LOD ≤ 1). Tag: `glazing`. Sem pivôs.

## Testes exigidos

Número de aberturas por variante da família (carro: 6 com 3 portas, 8 com 5 portas); isolamento de sub-seed; vidro translúcido exportado com `BLEND`.

## Mudanças da v2 (ADR-09, ADR-11)

- `ApertureSocket` com `corners` de qualquer número de lados (convexo), `attachGroup` e `attachOrigin`: o vidro de uma porta ou tampa vira peça do painel e acompanha o pivô.
- Sem fundo escuro quando a família modela o interior (`darkBacking: false`). Moldura com recuo seguro: se a abertura for pequena demais, usa só o vidro.
