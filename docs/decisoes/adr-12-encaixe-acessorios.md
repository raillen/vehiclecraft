# ADR-12 — Encaixe de acessórios: recorte em prisma, sonda de superfície e detector

- **Status:** aceita (evidência: `tests/fitment.test.ts` — 10 casos, 19 presets; `tests/popup.test.ts` — 7 casos; capturas Chrome + SwiftShader de 05/12/2026)
- **Complementa:** [ADR-08](adr-08-carroceria-loft.md) (o loft continua sem booleanas) e [ADR-11](adr-11-estilos-portas-paineis.md).
- **Revisar se:** um acessório precisar de recorte não convexo, ou o custo do recorte passar do orçamento de LOD.

## Contexto

Revisão do mantenedor (v0.4): faróis eram lajes planas pousadas numa frente curva — a lataria os atravessava, de lado o vão parecia vazio; peças internas (vedações, cofre, canaleta do capô) apareciam pela pele quando a seção ganhou barril e o nariz ficou abaulado; a grade se projetava 2–4 cm. O pedido: todo acessório se adapta à curvatura, aos espaçamentos e aos vizinhos, e o sistema detecta sobreposição.

## Decisão

1. **Recorte em prisma da casca pronta** (`generators/shared/mesh-cut.ts`). Um acessório embutido declara sua abertura (contorno 2D + referencial); a família corta suas cascas fixas (`body.lower`, `body.front-face`, `body.rear-face`, `body.bumpers`) ao adicioná-las. Triângulos são divididos exatamente na borda (Sutherland–Hodgman contra cada aresta do fecho convexo), com posição, normal e UV interpolados e sem lascas degeneradas. O loft em si continua sem booleanas.
2. **Sonda de superfície** (`generators/shared/surface-probe.ts`): `createHeightField(cascas, referencial, janela)` responde a altura da lataria ao longo da normal em (u, v). O soquete de lâmpada ganhou `flush` e `surface`; o módulo `lights` v3 monta **lente e alojamento conformes** (lente em anéis assentada 2 mm sob a superfície e relaxada; paredes da borda do vão até uma placa de fundo) e põe a ótica plana atrás do ponto mais raso da lente.
3. **Grade embutida**: `grilleOpenings` abre o vão; a grade recua 1,6 cm e só o lábio da moldura fica saliente.
4. **Peças internas leem a pele real**: `skinHalfWidthAt(z, y)`, `minSkinHalfWidth`, `skinTopAt(z, x)` (seção com barril, ombro e arredondamento de planta) substituem `largura − constante`.
5. **Acessório móvel embutido (farol escamoteável):** o soquete leva um `RetractMount` (bolsão no topo do bico com referencial inclinado só para frente/trás); o módulo devolve o contorno em `lampOpenings` e monta tampa conforme, caixa, ótica e cuba. As peças que andam juntas ficam num `NamedPivot`; **emissores** de canal de luz são exceção à regra "origem = pivô": mantêm a origem no próprio centro (escala 0 apaga) e viajam como nós filhos.
6. **O corte limpa o que fica dentro da abertura**, não só a casca: capô e sua face interna, vedações e cofre (`LAMP_CUT_PARTS`). Faces paralelas ao prisma inteiras dentro da abertura também saem; uma malha cortada é compactada (sem vértices órfãos) e uma não tocada volta intacta.
7. **Detector** em `tests/fitment.test.ts` e `tests/popup.test.ts`: nenhuma peça interna/de motor acima ou fora da pele nem à frente do nariz; grade, barras e faróis sem sobreposição na vista frontal; lâmpadas e grade sem saliência além do nariz; o loft encontra suas tampas (sem costura aberta); grade acima da placa; nada do cofre entre lente e refletor; cobertura exata de polígono côncavo e do recorte; pop-up rente fechado, lente vertical e livre aberta, abertura sem atravessar a lataria, bolsão vazio.

## Consequências

- Mudar o formato da lâmpada muda as cascas recortadas da família (teste de isolamento atualizado: só elas podem mudar).
- Os tampos de contorno (`buildExtrudedOutlineMesh`) passaram de leque do centroide para recorte de orelhas: contornos côncavos (seções em barril, faróis varridos) não deixam mais buracos, com n − 2 triângulos.
- Custo: o recorte e a lente conforme somam triângulos; LOD1/2 usam amostragem mais grossa para caber em 18k/9k.
- Contrato `NamedPivot` ganhou a exceção dos emissores (viewport e GLB já aninhavam filhos com deslocamento).
- Duas regressões achadas e corrigidas no caminho: a estação da ponta do nariz era descartada por "aperto" (costura aberta de 9 mm) e a canaleta do capô furava a quina.

## Reversão

Remover `flush` dos soquetes e as aberturas da grade volta às peças sobrepostas; o detector continua valendo para peças internas.
