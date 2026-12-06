# ADR-08 — Carroceria por loft de estações, sem operações booleanas

- **Status:** provisória; **parcialmente substituída por [ADR-11](adr-11-estilos-portas-paineis.md)** (portas, tampas e para-brisa deixam de ser vidro sobre a pintura)
- **Revisar se:** a família precisar de portas abertas, interior visível, recortes não convexos ou superfícies de classe A.

## Contexto

Booleanas de malha (CSG) são caras, frágeis e difíceis de manter determinísticas com float. O PropCraft já usa loft/sweep/revolução.

## Decisão

- **Corpo inferior**: loft de seções transversais (metade x ≥ 0, espelhada) ao longo de Z. Cada seção vai do assoalho ao capô, com raios de soleira e ombro.
- **Caixa de roda sem booleana**: dentro do arco, a borda inferior da lateral sobe até a curva `y = R + √(r² − dz²)`; estações duplicadas no mesmo z criam as paredes verticais nas pontas do arco. Por baixo do eixo a lateral fica aberta até o chão, como num carro real.
- **Cabine**: segundo loft com lateral plana inclinada (tumblehome); altura do topo limitada pelas linhas do para-brisa e da traseira (vertical, inclinada ou kammback).
- **Vidros**: as aberturas são quadriláteros calculados **no plano exato** da lateral, do para-brisa e do vidro traseiro e oferecidos ao módulo `glazing` como sockets. O módulo põe fundo escuro + vidro + moldura por cima da pintura (sem recorte).
- **Normais**: média das normais das faces adjacentes ponderada pelo **ângulo** que cada face tem no vértice (`recomputeSmoothNormals`, ver a emenda abaixo), sempre coerentes com o winding.

## Consequências

- Silhueta controlável por poucas medidas reais (comprimento, entre-eixos, balanços, cintura, inclinações).
- Arestas vivas ficam levemente suavizadas pela normal média.
- Portas não são peças separadas; não há pivô de porta no slice.
- Bug encontrado e corrigido durante a implementação: estações a menos de 2 cm fora do arco eram tratadas como dentro dele e dobravam a malha (pego por `GEOM_WINDING_MISMATCH` em receitas aleatórias).

## Emenda — normais ponderadas por ângulo e soldadas nas emendas (frisos "de lata soldada")

- **Contexto.** O mantenedor reprovou os frisos e a "soldagem" da carroceria: parecia um monte de primitivas dobradas. Medido na base 29bcab2: (1) a média ponderada por área deixa uma fatia fina (estações a 2 mm, no vão das portas e nos cantos) sem voz ao lado de uma face longa, e a normal vira unilateral; (2) cada peça só enxerga as próprias faces, então a normal de uma porta e a do para-lama no mesmo ponto da fresta diferem (porta×soleira 6,7° em média, 12,3° no máximo; capô×corpo 4,5° e 9,8°; porta×porta 7,6°; tampa×corpo e tampa×teto até 17,6° e 9,4°; pontas dos arcos de roda 22,7°).
- **Decisão 1: ponderar pelo ângulo.** `recomputeSmoothNormals` soma a normal unitária de cada face vezes o ângulo interno da face no vértice (Thürmer–Wüthrich; `atan2(|u×w|, u·w)`). Uma fatia de 2 mm pesa o mesmo que uma face de 100 mm, então o vértice entre elas fica na bissetriz, e não na normal da face longa. Vale para todos os usuários (loft, varredura, torno, vidros, sonda de superfície, barra e pop-up de luz); em malha de estações uniformes o resultado é praticamente o de antes, e nenhum usuário tem posição que dependa da normal (só as cascas internas, ver as consequências). Ficou de fora o peso pelo inverso do comprimento das arestas (Max): no capô e no teto é exato, mas num vinco de 4 mm ele puxa a normal da lateral inteira para a face minúscula.
- **Decisão 2: soldar nas emendas.** `weldSeamNormals` (`generators/shared/seam-normals.ts`) roda no fim de `buildCarBody`, antes do corte das lanternas. Entre `body.lower`, `body.greenhouse` e as peles curvas de capô, portas, porta-malas e tampa traseira, cada vértice faz a média (duas rodadas) da própria normal com a de vértices de **outra** peça a até 4,6 mm (duas frestas de porta e um fio) e a menos de 25°, e com as duplicatas da **mesma** peça no mesmo ponto (as paredes do loft nas pontas dos arcos). Fora da solda: tampas planas de fechamento (`front-face`, `rear-face`, painéis traseiros do porta-malas e da tampa), cascas internas, frisos e tudo que passa de 25° (cinturão, base do para-brisa, parede do poço da roda). Posições, UVs e índices não mudam; a ordem de varredura é a dos vértices, sem sorteio.
- **Consequências.** Capô e teto: desvio da normal em relação à geometria de 0,56° (área) para 0,28° no capô; no teto de 1,12° para 0,55° (o resto é a curvatura de 14°/m do ápice ao lado de uma fatia de 9 mm; só desaparece juntando as estações). Frestas: porta×soleira, capô×corpo, porta×porta, tampa×corpo e tampa×teto passam de 4–13° para 0–1,7°. As cascas internas (`*.inner`, `interior.headliner`) são deslocadas 24 mm ao longo da normal e por isso se movem até ~9 mm no golden de geometria; a pele externa não muda um vértice.
- **Reversão.** Voltar `recomputeSmoothNormals` à soma sem peso e tirar a chamada de `weldSeamNormals` restaura o sombreamento anterior.

## Emenda 2 — vinco que acompanha o ombro, linha de caráter dentro da margem da estufa e fresta do pilar B

- **Contexto.** "Quando você altera a linha de caráter fica pior ainda." Medido na seção lateral (`lowerSection`): onde o capô ou a tampa cai (para-lama em z ≥ 1,68; traseira em z ≤ −2,01), `ascending()` empurrava `crease`, `creaseTop` e o início do ombro para uma folga de 4 mm; o resultado era um degrau quase horizontal (65–79° da vertical) no canto do para-lama sobre o farol (em z = 1,8: 28 mm de degrau com `smooth`, 30 com `crease`, 34 com `channel`, 36 com `sculpted`). Além disso, `eraCrease` chegava a 20 mm na época atual com `sculpted`, acima dos 18 mm (`MAX_CREASE_METERS`) para os quais a margem da estufa (`greenhouseInset`) é dimensionada, e a fresta entre duas portas era o dobro (4,4 mm) da fresta porta × corpo (2,2 mm), porque cada porta recua `SHUT_LINE_GAP_METERS` dos dois lados.
- **Decisão 1: o vinco desce com o ombro, sem espremer.** O topo da faixa (`creaseTop`) fica `MIN_CREASE_CLEARANCE_METERS` (20 mm) abaixo do início do ombro: `easeUnderCeiling` deixa o valor nominal intacto enquanto a folga nominal for ≥ 30 mm (o teto mais 10 mm de joelho) e dali o aproxima do teto por uma curva C¹ (`u·k/(u+k)`, sem exponencial, para ser igual em qualquer motor JS) que nunca o alcança. A base da faixa (`crease`) faz o mesmo contra `creaseTop − 22 mm`: a faixa nominal de 65 mm encolhe até 22 mm, o que mantém o segmento da faixa a no máximo 45° da vertical com os 18 mm de profundidade. Nas portas o nominal já está abaixo do teto (folga nominal de 31 mm na época atual e até 65 mm nos anos 80), então nada muda ali. `ascending()` ficou só como guarda de última instância para seções sem altura.
- **Decisão 2: `eraCrease` ≤ `MAX_CREASE_METERS`.** A profundidade da linha de caráter nunca passa do que a margem da estufa prevê.
- **Decisão 3: fresta do pilar B igual às outras.** `doorEdgeGaps`: a porta cede a fresta inteira ao corpo e metade dela à porta vizinha; a fresta entre portas passa de 4,4 para 2,2 mm. A dobradiça acompanha a borda dianteira da porta traseira.
- **Consequências.** Prova em `tests/crease-profile.test.ts`: folga creaseTop→ombro ≥ 20 mm (pior caso 20,4 mm) e segmentos ≤ 45° (pior caso 39°) em todo z, nas 5 carrocerias × 4 linhas × 4 épocas × 3 narizes × para-lama −25/0/+55 mm; antes, 4 mm e 77°. O nariz perde pouco da folga para o farol (a lâmpada se encosta no vinco: altura máxima do farol do SUV de 133 para 129 mm), e `fitment`, `light-bar`, `taillamps` e `lights-grammar` seguem verdes sem mexer em nenhum limite. A margem da estufa no fim da cauda dos hatch continua negativa (até −6,6 mm com `sculpted`, antes −8,6): o resto vem do afinamento da planta, que existe até com a linha lisa (−0,3 mm), e só some se a base da cabine passar a seguir a base da carroceria (pendente).
- **Pendente (fora do escopo desta entrega).** Estações duplicadas e vértices órfãos do loft; estações de canto da planta; filete no encaixe (tuck) do ombro; coroa do capô.
