# Editor de vinil e decalques — como os jogos organizam e o que isso exige de nós

Parte da [pesquisa de customização externa](README.md). Complementa o item "Editor de Vinil e Decalques" do ROADMAP e a ficha `docs/vehicles/families/` de ground.car (§11.2, `vinylLayers`). Pesquisa de 2026-12-15; nada editado fora desta pasta.

## Resposta curta

- Todos os jogos usam **pilha de camadas**, cada uma com posição, rotação, escala, espelho e opacidade, **projetada em zonas do carro**.
- Os limites variam de 80 decalques por seção (Heat) a 3.000 camadas (Forza). Para nós, 1.000–2.000 por carro é de sobra; o custo real é o bake, não a pilha.
- GT7 só aceita **SVG**, até 15 KB, sem gradiente, sem bitmap embutido e com texto convertido em curvas. É um bom molde para nosso subconjunto de SVG.
- PNG e SVG importados são entrada não confiável: precisam de lista permitida de elementos, limites de tamanho e rasterização no bake.

## Comparação

| Aspecto | Forza (FH3/FH5) | NFS Heat / Unbound | GT7 | Fonte |
| --- | --- | --- | --- | --- |
| Limite de camadas | 3.000 no FH5 (FH6 indicado igual em fórum); FH3 por zona: para-choques 1.000 cada, laterais 3.000 cada, capô/teto 3.000, asa 1.000 | Heat: até 80 decalques por seção (frente, esquerda, trás, direita, teto, vidros); Unbound: ~500 no lançamento, 1.000 relatado por jogador | GT Sport (wiki de fãs): 1.000 por pintura (300 corpo, 150 capô, 50 espelhos, 100 asa traseira, 150 outros); GT7: o manual diz que há limite de sobreposição e de total, sem números | [V1] [V2] [V3] [V4] |
| Transformação por camada | posição, tamanho, giro, inclinação (skew), transparência | mover, girar, escalar; espelho adicionado ao editor do NFS 2015 (300 camadas) | mover, girar, escalar, espelhar, inclinar | [V1] [V3] [V4] |
| Espelhar no lado oposto | por camada | espelho no editor (NFS 2015) | por camada | [V1] [V3] |
| Grupos | "grupo de vinil" salvo como um objeto único; FM8 permite escala não uniforme e transparência do grupo, FH6 não | sem fonte | decalques salvos na biblioteca, reuso conta como um | [V1] [V4] |
| Máscaras | sem fonte | sem fonte | sem fonte | — |
| Acabamento por camada | transparência; acabamento de pintura vem de fora do editor | sem fonte | sem fonte | — |
| Importar imagem própria | não | não | sim, por SVG no site oficial (Decal Uploader) | [V4] |
| Projeção | plana por zona (capô, laterais, teto, para-choques) | idem, por seção | idem | [V1] [V3] [V4] |

"Sem fonte" = não achei referência utilizável.

## O que isso significa para o VehicleCraft

Já planejado no ROADMAP: `base.vinylLayers`, projeção plana por zona, gizmo, bake em CPU para atlas 512/1024 (baseColor, normal, metallicRoughness), importação de SVG/PNG sanitizados. A pesquisa confirma o desenho e sugere:

| Decisão | Proposta | Motivo |
| --- | --- | --- |
| Zonas | `top`, `left`, `right`, `front`, `rear`, `hood`, `roof` como na ficha, mais `wing` e `mirrors` | o Forza e o GT separam asa e espelhos |
| Limite por zona | começar com 80–100 camadas por zona e 500 no total; subir só com medida de bake | Heat limita por seção; mantém o bake rápido (inferência) |
| Transformações | mover, girar, escalar (x e y separados = esticar), inclinar, espelhar no lado oposto | todos os jogos oferecem; `mirrorToOppositeSide` já está na ficha |
| Grupos | grupo = lista de camadas com transformação comum; escala não uniforme só no grupo se for barato | Forza (FM8) |
| Máscaras | fora do primeiro corte; reavaliar depois | sem fonte de uso nos jogos |
| Acabamento por camada | `tint`, `opacity`, `blend`, `roughness`/`metalness` já na ficha; manter | cobre o que o GT7 deliberadamente tira (sem soma/multiplicação) |
| SVG aceito | subconjunto parecido com o do GT7: ≤ 15 KB, sem gradiente, sem bitmap embutido, texto como curvas, sem filtros | reduz superfície de ataque e custo de raster |
| PNG aceito | limite de dimensão (ex.: 1024 × 1024) e de bytes; só decodificação segura | inferência; o jogo não importa PNG, nós sim |

## Riscos e como mitigar

| Risco | Detalhe | Mitigação |
| --- | --- | --- |
| XSS e scripts em SVG | `<script>`, `foreignObject`, atributos `on*`, URLs `javascript:` | lista permitida de elementos e atributos; rejeitar o resto [V5] [V6] |
| Entidades e DTD ("billion laughs") | XML pode explodir memória | ler XML com DTD e entidades desligados [V5] [V7] |
| Referências externas (SSRF) | `href` para URL, `<use>`, `<image>` externo | proibir qualquer referência fora do próprio arquivo [V5] [V7] |
| Determinismo | o bake deve dar o mesmo resultado em toda máquina | identificar a camada pelo hash do conteúdo sanitizado; rasterizar na resolução do atlas, em CPU, sem dependência de fonte do sistema (texto vira curva) |
| Custo | muitas camadas × atlas grande | limite de camadas e de resolução; cache por hash |
| Direitos autorais | usuário importa logos de terceiros | só aviso na interface; não verificamos |
| Tamanho do GLB | atlas 1024 × 3 mapas | já previsto no ADR-02 (bake no GLB) |

## Fontes

| Id | URL | Qualidade |
| --- | --- | --- |
| V1 | https://support.forza.net/ (limites de camadas do FH3 por zona; devolveu 403 direto, lido por resumo de busca) e https://forums.forza.net/ (grupos de vinil no FM8; escala não uniforme) | oficial, não lido direto; fórum fraco |
| V2 | https://needforspeed.miraheze.org/wiki/Visual_customization_(Heat) (80 decalques por seção) e fóruns Steam/EA sobre o Unbound | wiki de fãs; fóruns fracos |
| V3 | https://nfs.fandom.com/wiki/Need_for_Speed_(2015)/Wrap_Editor e https://www.ea.com/en-gb/news/need-for-speed-update-1-wrap-editor (300 camadas, espelho) | wiki; notícia oficial |
| V4 | https://www.gran-turismo.com/us/gt7/manual/liveryeditor/03 e /06 (Decal Uploader, SVG) e https://gran-turismo.fandom.com/wiki/Livery_Editor (números do GT Sport) | oficial (manual, só título legível na busca direta) e wiki |
| V5 | https://www.fortinet.com/blog/threat-research/scalable-vector-graphics-attack-surface-anatomy | blog de fornecedor |
| V6 | https://safeguard.sh/resources/blog/asvs-5-v1-3-4-sanitize-svg-uploads (OWASP ASVS 5.0 V1.3.4) | blog de fornecedor |
| V7 | https://www.svggenie.com/blog/svg-xss-sanitize-guide | blog, fraca |

Inferências minhas estão marcadas como "inferência" ou "proposta". Números de GT7 e de Unbound não têm fonte oficial.

## Documentos a atualizar depois (não editados nesta tarefa)

- ROADMAP: seção "Editor de Vinil e Decalques" (limites por zona, subconjunto de SVG).
- Ficha da família car §11.2: adicionar zonas `wing`/`mirrors` e o subconjunto de SVG.
- CHANGELOG: registrar a pesquisa quando for incorporada.
