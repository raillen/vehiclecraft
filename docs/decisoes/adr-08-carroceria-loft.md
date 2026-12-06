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
