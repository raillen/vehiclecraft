# Lições do gauntlet

O que funcionou, o que falhou, técnicas descartadas e por quê. Uma entrada por lição, com a onda e a data.

## Antes do gauntlet (15–16/12/2026)

- **Manifold — `Mesh.merge()` devolve uma malha nova.** É ela que se passa a `new Manifold(...)`, não a original. Com a original, a importação falha com "Not manifold".
- **Manifold — a casca do para-choque já é fechada.** O sweep com tampas é manifold depois do `merge`, então dá para cavar nichos direto nela (`carveMesh`).
- **Medir recorte por volume, não por vértice.** O sweep do para-choque é grosso. Procurar vértices perto do furo não acha nada; a diferença de volume entre LOD 0 e LOD 1 mostra o recorte.
- **`presetRecipe` recebe o objeto do preset**, não o id. Com o id, todas as sondas medem o mesmo carro.
- **A página de captura precisa carregar o núcleo Manifold.** Sem `loadSolidKernel`, qualquer captura de LOD 0 com peça sólida (grade em colmeia, aro fundido, para-choque cavado) falha. Achado na Onda 0.

## Onda 01 (16/12/2026)

- **Fonte de página inicial não vale.** Loja ou fórum citado pela home não deixa o juiz conferir a medida (D08). Cite a página do produto ou marque a medida como hipótese.
- **Mediana só com uma grandeza.** Misturar acervo de decalques com limite por carro inflou a meta de vinil (D01, D02). Antes de tirar a mediana, separe a unidade de cada número.
- **Referência circular.** Usar as medidas do próprio código como referência de uma peça que o mantenedor reprovou (retrovisores) não serve de régua (D09).

## Onda 00 (16/12/2026)

- **Mudança plantada precisa mudar todos os alvos.** As paletas nomeadas (`base.palette`) têm precedência sobre `base.primaryColor`; o patch só com a cor detectou 12/36. Use `{"base.palette":"custom","base.primaryColor":"#d0021b"}`.
- **Ruído 0 não calibra o limite.** Com SwiftShader determinístico, o limite precisa ser calibrado pela menor mudança que importa (retrovisor +10 mm, maçaneta +5 mm), não pelo ruído (O2).
- **`open=0` não é "nenhuma abertura".** Na captura, `open=0` virava filtro `openOnly='0'` e fechava a porta da vista `interior` (O1).
- **Teste de limpeza confere o efeito, não só o processo.** O teste de sinal conferia que o Chrome morre, mas não que o perfil em `/tmp` some; o README prometia as duas coisas (N1 da iteração 2).
- **Versão de testes não é versão lançada.** O CarX Street saiu com 700 camadas; o 500 vinha do PTR. Confira a nota da versão pública (D24 da Onda 01).
- **Largura × altura: confira a orientação na fonte.** O vidro do retrovisor saiu trocado no catálogo, e o critério de aceite herdaria o erro (D26).
