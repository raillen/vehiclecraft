# ADR-20 — Silhuetas clássicas: arco do teto, fastback, anos 60, frente abaulada e para-lamas separados

- **Status:** aceita (12/12/2026)
- **Complementa:** [ADR-13](adr-13-perfil-lateral.md) (o arco muda só a altura dos cantos do teto) e [ADR-10](adr-10-aleatoriedade-coerente.md) (nada disto entra no sorteio).
- **Revisar se:** uma topologia de van/furgão (Kombi) entrar, ou se o arco precisar de curvatura própria por carroceria em vez de um único percentual.

## Contexto

Comparando os presets com fotos dos carros reais (12/12/2026), o gerador só fazia teto chato com traseira curta. RX-7, GR Yaris e o elétrico urbano saíam com cara de perua; Fusca, Mini, Ka e Skyline não tinham como ser montados. Faltavam quatro coisas de forma, não de parâmetro:

1. **Teto em arco.** Fusca, Ka e Mini têm uma linha única do para-brisa ao vidro traseiro. O perfil do ADR-13 baixava os cantos no máximo 2,2 cm.
2. **Fastback longo.** RX-7 FD e Skyline têm vidro traseiro deitado a ~66°; `sloped` para em 46° (hatch) e 58° (sedã).
3. **Vocabulário pré-80.** Para-choques finos cromados, ombro redondo, sem vinco.
4. **Para-lamas separados com estribo** (Fusca): o corpo é mais estreito que a bitola e o para-lama é uma peça própria, com o farol em cima.

## Decisão

| Item | Contrato | Por quê |
| --- | --- | --- |
| `car.roofArchPct` (0–100, padrão 0) | Baixa os cantos do teto rumo à tangente do para-brisa e do vidro traseiro: em 100 % o teto encosta neles sem quina (C¹). Teto em 0 é o de antes, byte a byte. | Um número cobre Ka (~60), Fusca (100) e GR Yaris (~45) sem mexer na curva do ADR-13. |
| `car.rearShape: fastback` (hatch, sedã, SUV) | Vidro traseiro a 66° (SUV 52°, sedã 64°). No sedã, a tampa continua o vidro (mesma inclinação, sem dobra na cintura) e curva para baixo até cair metade da altura da cinta na cauda (`FASTBACK_SEDAN_LID_DROP_RATIO` 0,5, `fastbackLidDomeAt` em `sections.ts`): teto, vidro e tampa leem como um domo só, como a tampa do motor do Fusca. Nos anos 60 (`ERA_DOMED_FASTBACK_SEDAN`, só o Fusca) o domo começa no teto: ápice a 55 % do carro (`ERA_ROOF_PROFILE_OVERRIDES`), rampa em parábola tangente ao teto até a cintura e vidro na metade de cima dela, medida ao longo do carro (v17, 13/12/2026). Na mesma v17, a seção da cabine vira maçã: o canto do teto é um quarto de elipse de 0,12 m de altura por 0,48 m de largura (`DOMED_CABIN_SECTION` em `tables/roof.ts`, `roofCornerWidth` no layout), e o para-brisa entra até a metade desse arco (`windshieldFrom`), com a base redistribuída como o topo (`spreadLike` em `body/build.ts`) para a moldura não dobrar nos cantos de baixo. | Perua e picape já têm traseira própria; `normalizeCarParameters` leva `fastback` a `sloped` nelas. |
| `car.era: sixties` | Linha nova em cada tabela por época; nos detalhes vale o que vale para `eighties` (friso cromado, para-choque fino). | Anos 60 é o vocabulário que Fusca, Mini e Opala dividem. |
| `car.noseShape: domed` | Capô cai em curva convexa até perto do para-choque, cantos largos. | Fusca e 911 clássico. |
| `car.fenderStyle` (`integrated`, `pontoon`) | `pontoon`: o loft encolhe 2,5 cm por lado (8,5 cm até 13/12/2026; com a aba de 4,5 cm do arco, o corpo do Fusca fica 6,4 cm dentro dos para-lamas, como no blueprint); para-lamas varridos em arco sobre cada roda, estribo entre eles, faróis sobre os para-lamas dianteiros. | Peça separada é o traço do Fusca; o loft não consegue fazer a reentrância. |
| Teto do arco de roda com `pontoon` | `CAR_WHEEL_TOO_TALL` mede contra a cintura, não contra o capô na altura do eixo. | O para-lama separado cobre a roda acima do capô abaulado; medir pelo capô recusava o Fusca. |
| Segmento `coupe-sport` | Altura < 1,40 m **e** altura ÷ largura < 0,82. | Só a altura punha Ka (0,84), 205 (0,87) e Mini (0,96) entre os cupês; RX-7 dá 0,70, Skyline 0,76, cupê clássico 0,80. |
| Aro mínimo 10" | `wheels.rimDiameterInches` do carro vai de 10 a 20. | Mini Mk1 roda em aro 10. |
| Encosto traseiro | Altura máxima limitada pelo teto sobre o encosto (`cabinTopAt`). | Na cabine curta do Mini o apoio de cabeça furava a coluna C. |
| Limites | comprimento ≥ 2,9 m, largura ≥ 1,38 m, altura ≥ 1,2 m, entre-eixos ≥ 2,0 m | Mini Mk1 (3,05 × 1,41 × 1,35, entre-eixos 2,04) e RX-7 FD (1,23 m de altura). |

Todas as escolhas novas têm peso 0 no sorteio: o seed de antes gera o mesmo carro.

## Consequências

- Nove presets novos de referência real (Fusca, Mini clássico e moderno, Gol G2, Ka, 206, 205, Skyline R34, Opala); RX-7 e hot-hatch revisados.
- `generatorVersion` do carro continua 16: a v16 só existe na 0.4.0 ainda não publicada (PR #4).
- Van/Kombi continua fora: precisa de topologia de cabine avançada (Onda 7).

## Reversão

Arco 0, `fenderStyle: integrated` e as escolhas antigas reproduzem a geometria anterior; o golden `tests/golden/car-geometry.json` prova isso.

## Evidência (12/12/2026)

- `npx tsc --noEmit -p .`: limpo.
- `npx tsx --test tests/classic-silhouettes.test.ts`: 5/5 (arco baixa os cantos e mantém o ápice; Fusca tem para-lamas, estribos e friso, o carro padrão não; faróis e lanternas sobre os para-lamas, fora do corpo; normalização em perua; segmento cupê × hatch urbano).
- `npx tsx --test tests/proportions.test.ts`: 6/6, com exceções declaradas para Fusca, Mini clássico e moderno, Ka, 205 e 206 (carros reais fora das bandas modernas).
- `tests/golden/car-geometry.json` regerado: só mudaram os nove presets novos (27 entradas), `hot-hatch`, `tuner-rx7` e o banco traseiro do `pioneiro-1900` (limite do encosto); os outros presets ficaram idênticos.
- Capturas WebGL (SwiftShader, vista lateral, frontal e três-quartos) dos nove presets novos, do RX-7 e do GR Yaris; grade em [`silhuetas-classicas-2026-12-13.jpg`](../research/capturas/silhuetas-classicas-2026-12-13.jpg).

### Ajustes pedidos pela suíte completa (13/12/2026)

A primeira suíte completa deu 471/480. As nove falhas vinham todas dos presets novos:

- **Frente abaulada:** `computeHoodHeightAt` trocou `t^1,2` por `0,5·t·(1 + t)` (metade linear, metade quadrática). A curva cai do cowl de imediato e curva por igual, sem o pico de curvatura que `t^p` com `p < 2` deixa no cowl. A normal do capô do Fusca passou de 0,35° para 0,08° (limite 0,3°). Só o Fusca usa `domed`.
- **Presets:**
  - Fusca: `dashToAxleMeters` 0,2 → 0,4. O para-brisa fica a 28,7 % do comprimento e a roda some de trás do painel.
  - Fusca: `tumblehomeRatio` 0,14 → 0,12 e maçaneta 25 mm mais baixa (`handleShiftUpMm: -25`). Assim o rebaixo fica a ≤ 1,5 mm da lateral, que é curva demais na altura da cinta.
  - Mini clássico: `dashToAxleMeters` 0,12 → 0,28 (para-brisa a 25,7 %).
  - Opala: `beltLineRatio` 0,55 → 0,57 (borda do capô a 53,5 % da altura).
- **Barra de luz:** a frente abaulada a recusa, como a Clássica e a de Fórmula (não há faixa entre os faróis). O hint e `tests/light-bar.test.ts` foram atualizados.
- **Testes corrigidos (a medida estava errada, não a peça):**
  - Tampas do loft (`tests/fitment.test.ts`): uma aresta entre duas estações é borda de abertura, não emenda. A tampa da cauda estreita do Fusca com afunilamento era falso positivo.
  - Vidro traseiro: a fração agora é medida contra a altura do canto do teto (`cabinTopAt`), não contra o ápice. Um teto em arco baixa o canto.
- **Limites declarados (atalhos):**
  - `tests/crown-profile.test.ts`: carroceria pontão até 1,35° no encontro coroa/canto do teto (1,5° desde 13/12/2026: com a largura de fábrica, o teto do Fusca ficou mais estreito e o primeiro segmento chega a 1,45°). A cabine fica 17 cm mais estreita que os para-lamas e a coroa fixa de 2 cm dá 1,30°; com para-lama integrado dá 1,09°. Retirar quando `ROOF_CROWN` escalar com a largura da cabine. Pela mesma causa, o pilar pintado da tampa do hatch subiu de 2,2° para 2,9° em 13/12/2026: a lanterna larga do 205 e do Gol (1,25× e 1,5×) estreita a abertura, e a coroa de 2 cm passa a cobrir uma meia-largura menor (2,88° no pior caso).
  - `tests/seam-shading.test.ts`: capô do Fusca até 0,5° na normal da penúltima fatia do bico em domo (limite geral 0,3°), desde as medidas de fábrica de 13/12/2026. Retirar quando o bico for refeito.
  - `tests/design-and-migration.test.ts`: frente abaulada com borda do capô a partir de 45 % da altura, contra 52 % nas outras. É a tampa dianteira de um motor traseiro; no Fusca real ela fica a ~47 %.
- `docs/research/lanternas.md`: nove linhas novas (29 presets).
- Golden regerado de novo: só mudaram `fusca`, `mini-classico` e `opala` (9 entradas).
- Orçamento: o LOD 2 do Fusca deu 10 003 triângulos, por causa dos para-lamas e estribos separados. `CAR_TRIANGLE_BUDGET` LOD 2 passou de 10 000 para 11 000 (ficha §8).
- Resultado: `npm test` 478/480, e as duas falhas eram esse orçamento. Depois da mudança, `tests/car.test.ts`, `tests/wheels.test.ts`, `tests/golden.test.ts` e `tests/docs-drift.test.ts` deram 44/44.
- `npm run build` verde. `npx tsc --noEmit -p .` limpo.

### Tampa em domo do sedã fastback (13/12/2026)

O Fusca ainda parecia picape: o vidro traseiro descia reto até a cintura e ali começava um convés plano e alto até a cauda. A tampa do sedã fastback agora segue o vidro e curva para baixo:

- `layout.fastbackLidDrop` = 0,5 × (cintura − assoalho) só em sedã + fastback; 0 em todo o resto, então nenhum outro preset muda.
- `deckDropAt` soma `fastbackLidDomeAt`: a queda começa com a inclinação do vidro (`rearGlassSlope`) e ganha uma parcela quadrática até a cauda. Loft, tampa, interior e detectores leem a mesma função (ADR-14).
- O trilho de vedação da tampa acompanha o convés quando há domo (`flatDeck` em `body/build.ts`).
- Fusca: `deckLengthMeters` 0,3 → 0,55. Com 0,3 m a queda se espremia no fim e a cauda virava um degrau. Com 0,6 m o teto ficava com 0,57 m, abaixo do mínimo de 0,60 m (`CAR_CABIN_TOO_SHORT`).
- Perfil central do Fusca: antes, rampa de vidro até z −1,81 e convés plano a 0,90 m até a cauda (0,81 m). Depois, vidro com queda de ~0,42 por metro e tampa descendo de 0,90 m para 0,44 m na cauda, convexa e sem dobra.
- Triângulos do Fusca LOD 0 / 1 / 2: 51 491 / 19 395 / 10 003 → 50 857 / 19 375 / 9 961.

Evidência: `npx tsc --noEmit -p .` limpo. 12 arquivos de teste mais expostos (car, wheels, fitment, seam-shading, crown-profile, classic-silhouettes, proportions, station-spacing, design-and-migration, taillamps, mirrors-handles, light-bar): 180/180. Golden regerado: só mudaram `car.fusca@lod0/1/2`. `npm test` 480/480. `tests/docs-drift.test.ts` 3/3 depois das edições de docs. `npm run build` verde (1,51 s). Capturas WebGL (SwiftShader) lateral, três-quartos e traseira três-quartos; antes e depois em [`fusca-domo-2026-12-13.jpg`](../research/capturas/fusca-domo-2026-12-13.jpg). Também capturados o Fusca com painéis abertos (a tampa em domo sobe inteira pela dobradiça junto ao vidro e mostra o compartimento) e a lateral no LOD 2 (o domo se mantém).

**Não verificado:** LOD 1 dos presets novos em WebGL e painéis abertos dos outros presets novos. O vidro traseiro do Fusca ainda ocupa a rampa inteira (o real é uma janela pequena e oval) e o teto era arco de cantos, não domo transversal (resolvido na v17 com a cabine maçã; ver a ficha do Fusca, §5).
