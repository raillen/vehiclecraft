# ADR-16 — Convenção PBR: metal binário, pintura em camadas e mapa assado como verdade

- **Status:** aceita (evidência: `tests/pbr-convention.test.ts` — 30 casos: metal binário e rugosidade em [0, 1] em todos os presets fora da pintura, faixas de rugosidade do dossiê por preset, piso de luminância de metal puro, faixas dos acabamentos de pintura, os 19 presets de veículo gerados sem meio-metal nem metal escuro, e os mapas assados de ferro fundido, ponteira com têmpera, fibra de carbono e flocos metálicos; teste de mutação: a cor antiga do motor `#8c9196` reprova 20 casos com luminância 0,280; suíte 451/451 em 34 arquivos, `npx tsc --noEmit` e `npm run build` verdes em 11/12/2026; [captura antes/depois](../research/capturas/adr16-pbr-2026-12-11.jpg) em WebGL com SwiftShader, 8 tomadas, contagem de triângulos idêntica)
- **Complementa:** [ADR-02](adr-02-materiais-cpu.md) (bake na CPU, mapas no GLB), que fica com o *como*; este ADR fixa *quais valores* os mapas podem conter.
- **Revisar se:** o estúdio ganhar um metal de verdade mais escuro que o ferro (F0 abaixo de 0,456), um material com subsuperfície ou transmissão, ou se o glTF ratificar uma extensão de pintura automotiva com flocos; ou se o ambiente de estúdio do viewport mudar (a leitura da pintura metálica depende dele).

## Contexto

Até a v0.3 cada preset tinha `metalness` e `roughness` escolhidos a olho: aço pintado com 0,3 de metal, grade com 0,2, "metal escuro" com 0,85 e cor quase preta, ferro fundido do disco a 0,6 de metal médio, pintura brilhante com rugosidade 0,32. Isso dá superfícies que nenhum renderizador PBR (three.js, Blender Principled, Unreal) interpreta do mesmo jeito: metal parcial não existe na física de um pixel (ou ele conduz, ou é dielétrico), e um metal com cor-base quase preta lê como plástico sujo, porque a cor-base de um metal é o seu F0 e todo metal real reflete mais de 45 % da luz.

O dossiê da pesquisa trouxe as faixas de referência (Substance, physicallybased.info, documentação de Clear Coat do Unreal e Principled do Blender): verniz brilhante com rugosidade ≤ 0,08, cromo ≤ 0,05, alumínio usinado 0,2–0,4, pneu 0,8–0,95, couro ≈ 0,64, plástico 0,7–0,9, tecido 0,6–0,9, vidro ≤ 0,05.

## Decisão

1. **Metal é binário por pixel.** Fora da pintura, `metalness` vale 0 (dielétrico) ou 1 (metal nu). Transições — ferrugem, pátina, poeira sobre metal — são misturas espaciais *dentro do bake*, nunca um valor médio no preset.
2. **A pintura é a única exceção declarada.** O preset de pintura guarda a cobertura média de flocos (`paint-metallic` 0,62); o bake da pintura revaria isso por pixel e limita o máximo a **0,95** (o floco nunca cobre o pixel inteiro, porque fica sob o verniz).
3. **Pintura em camadas** (modelo Clear Coat do Unreal / Principled Coat do Blender): `roughness` é a base, `clearcoat` e `clearcoatRoughness` são o verniz quase espelhado por cima. O verniz padrão, quando o acabamento não diz, tem rugosidade **0,05** (`material-factory.ts`).
4. **Metal nu tem cor de metal.** Todo preset ou peça com `metalness` 1 tem luminância linear (Rec. 709, depois de sRGB → linear) **≥ 0,456**, abaixo do ferro (0,518), o metal mais escuro que o estúdio usa. Abaixo disso a peça vira dielétrica com cor escura (óxido, fuligem, pó).
5. **O mapa assado é a verdade.** No viewport, materiais detalhados não-vidro usam fatores 1 e deixam o mapa mandar; no GLB os fatores são 1 e o `metallicRoughnessTexture` leva R = 255, G = rugosidade, B = metalness. `KHR_materials_clearcoat` vai quando há verniz; `KHR_materials_ior` só quando o IOR difere de 1,5 (`textureIor`: vidro 1,52, lente 1,56).

### Valores que mudaram

| Onde | Antes → depois | Por quê |
| --- | --- | --- |
| `paint-solid` rugosidade | 0,32 → 0,06 | verniz brilhante ≤ 0,08 |
| `paint-metallic` | rugosidade 0,28 → 0,12; metal 0,55 → 0,62 | faixa metálica 0,05–0,15; cobertura de flocos |
| `aluminum-machined` metal | 0,9 → 1 | metal nu |
| `steel-painted`, `grille-mesh` metal | 0,3 / 0,2 → 0 | a tinta é dielétrica |
| `metal-dark` metal | 0,85 → 0 | cor abaixo de qualquer F0 de metal: é óxido enegrecido ou fuligem, dielétrico |
| `lamp-lens` rugosidade | 0,08 → 0,05 | faixa do vidro |
| `interior-dark` / `seat-fabric` rugosidade | 0,95 / 0,92 → 0,9 | teto da faixa de plástico e tecido |
| Acabamentos `gloss` / `metallic` / `pearl` / `chameleon` rugosidade | 0,16 / 0,34 / 0,26 / 0,22 → 0,06 / 0,12 / 0,08 / 0,08 | faixas do dossiê |
| Acabamento `satin` | rugosidade 0,44 → 0,32; metal 0,1 → 0; verniz 0,35 → 0,22 | faixa acetinada; verniz parcial |
| Acabamento `matte` verniz | rugosidade 1 → 0,35 | o fosco não tem verniz (`clearcoat` 0); o valor só fica coerente |
| Acabamento `chrome` verniz | 0,2 → 0 | cromo é metal nu |
| Fibra de carbono (bake) | metal 0,18 → 0 | fibra e resina são dielétricas |
| Vinil (bake) | rugosidade 0,32 → 0,46 | envelopamento não é verniz |
| Ferro fundido do disco (bake) | metal médio → metal 1 sobre o F0 do ferro (sRGB 0,757 / 0,745 / 0,735), com pátina intrínseca ≤ 0,22 que mantém metal ≥ 0,78 | metal nu; a ferrugem leve é a única transição |
| Ponteira com têmpera (bake) | parte do preset escuro → aço nu (metal 1) antes das faixas de óxido | metal nu |
| Substrato do envelhecimento | aço quando `metalness` de entrada > 0,5 | a ferrugem sai do metal, não da tinta |
| Cor do bloco do motor | `#8c9196` (0,280) → `#b4b8bc` (0,476) | piso de luminância |
| Cor do pneu (`rubber-tire`) | `#1b1b1c` (0,011) → `#2e2e30` (0,027) | dossiê: "cinza-escuro, não preto puro"; a faixa [0,02; 0,05] de luminância linear é escolha do projeto (o dossiê não dá número) |
| Cavidade da pintura (bake, Fase 4.4) | — → Laplaciano da altura com 4 vizinhos e volta em U/V: onde a superfície afunda, a rugosidade só sobe (rumo a 0,6) e a cor escurece até 30 % | sujeira e verniz quebrado assentam no fundo do risco e da lasca; sobre a ferrugem (0,92) a cavidade não devolve brilho; a força escala com min(1, desgaste + sujeira), então pintura limpa e fibra nova ficam intactas |
| Ferrugem de borda (bake, Fase 4.4) | só a soleira (V baixo) → soleira e borda de cima do painel (V ≥ 0,9) | a água para e a tinta lasca nas duas bordas do painel |

## Limites conhecidos

- O piso 0,456 é uma regra de cor, não de material: um metal colorido escuro de verdade (titânio anodizado, bronze escuro) seria reprovado. Nenhum existe no estúdio hoje.
- A pátina do ferro fundido e a ferrugem são misturas por pixel, então um pixel de transição pode ter metal entre 0,78 e 1. O teste proíbe só a faixa de meio-metal (bytes 27–189, ou seja, 0,1–0,75), não toda fração.
- O glTF não tem extensão de pintura com flocos: o GLB leva a cobertura média no canal B, e o brilho dos flocos fica no mapa de rugosidade e na cor. Um leitor que ignore `KHR_materials_clearcoat` vê uma pintura sem verniz.
- A cavidade é medida por texel: um risco mais fino que o texel só conta onde baixa o texel inteiro, então a 64–128 px (LOD 1–2 e PS1) parte dos riscos finos não escurece. O sulco da trama de fibra de carbono também é cavidade: a sonda de 12/12/2026 mostrou 7–25 % dos pixels de uma fibra **limpa** com rugosidade subindo até 0,6 (a trama vai no máximo a 0,30). Corrigido multiplicando a cavidade por min(1, desgaste + sujeira); o teste "a fibra de carbono limpa não ganha sujeira no sulco da trama" reprova a volta do erro com 4.032 pixels.
- O acabamento cromado de pintura é a exceção da exceção: é pintura (pode ter qualquer cor), então o piso de luminância não se aplica a ele.
- **A pintura metálica lê mais escura no estúdio do viewport.** Cinza médio do recorte da carroceria na captura: `car.compacto-moderno` 80,9 → 65,9, `car.sedan-familiar` 108,5 → 93,9. Causa: o estúdio (`bakeAutomotiveStudioEnvironment`) é um ciclorama escuro com softboxes; com rugosidade 0,12 a pintura reflete o fundo escuro com nitidez em vez de espalhar a luz das softboxes, e o difuso cai um pouco com metal 0,55 → 0,62. É o resultado físico, não defeito do material: se o mantenedor quiser carros mais claros, o ajuste é no ambiente (mais área de softbox), não nos valores deste ADR.

## Consequências

- `tests/pbr-convention.test.ts` reprova qualquer preset novo com metal parcial, metal escuro ou rugosidade fora da faixa, e qualquer peça gerada pelos 19 presets que fuja disso.
- O golden de materiais (`tests/golden/materials.json`) mudou em 1.285 impressões digitais: pele e borda das portas, disco, aro e pinça das rodas, puxadores, retrovisores, tampa traseira, luzes, painel, motor, carroceria, capô, faces, grade, escapamento, bancos, para-choques. Nenhuma geometria mudou. Somando este ADR, a Fase 4.4 (cavidade e ferrugem de borda, com a trava de desgaste/sujeira) e a cor nova do pneu, 1.584 das 2.695 impressões mudaram em relação ao commit `47bd491`, de novo sem mudar geometria (`tests/golden/car-geometry.json` idêntico byte a byte).
- O teste antigo de ferro fundido em `tests/design-and-migration.test.ts`, que exigia "metal médio < 0,65", foi trocado por "metal nu ≥ 0,9": era a regra que este ADR revoga.
- Materiais portados a partir de agora (skill `procedural-material-porting`) entram com metal 0 ou 1 e a rugosidade da faixa do dossiê; uma transição precisa ser espacial e ficar no bake.
