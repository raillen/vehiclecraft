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
- **Normais**: média ponderada por área das faces adjacentes (`recomputeSmoothNormals`), sempre coerentes com o winding.

## Consequências

- Silhueta controlável por poucas medidas reais (comprimento, entre-eixos, balanços, cintura, inclinações).
- Arestas vivas ficam levemente suavizadas pela normal média.
- Portas não são peças separadas; não há pivô de porta no slice.
- Bug encontrado e corrigido durante a implementação: estações a menos de 2 cm fora do arco eram tratadas como dentro dele e dobravam a malha (pego por `GEOM_WINDING_MISMATCH` em receitas aleatórias).
