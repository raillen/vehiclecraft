# Sistema de materiais

[Docs](../README.md) · Decisão: [ADR-02](../decisoes/adr-02-materiais-cpu.md) · [Registro de porte](porting-log.md)

## Fluxo

```mermaid
flowchart LR
  GEN[Gerador: PartMaterialSpec + paint] --> BAKE[core/materials: bakeMaterialMaps]
  BAKE --> VIEW[rendering: map + normalMap + metalness/roughnessMap, clearcoat, iridescence]
  BAKE --> PNG[core/encoding/png: LZ77 + Huffman dinâmico, RGB se opaco] --> GLB[export/glb: 3 PNGs + KHR clearcoat/iridescence/emissive_strength]
```

1. O gerador escolhe um **preset** (`MATERIAL_PRESETS` em `src/model/assets/contract.ts`) via `createMaterial` / `createPaintMaterial`. O preset define receita de textura, cor padrão, rugosidade, metalicidade e clearcoat.
2. `PartMaterialSpec` carrega a cor final (paleta), variante (ex.: padrão de banda), desgaste/sujeira/ferrugem da base (× `agingScale` da peça), `textureSeed` (sub-seed do dono), opacidade e emissão.
3. `createTextureBakeInput(material, estilo)` acrescenta a resolução do estilo (256/128/64 px) e a quantização RGB555 do retro-ps1.
4. `bakeMaterialMaps` produz, de forma determinística, três imagens RGBA8: **cor**, **normal** (derivada do campo de altura) e **metallicRoughness** (G = rugosidade, B = metal). Viewport e GLB usam o mesmo bake (chave de cache `textureCacheKey`). Materiais `flat` não assam normal nem metallicRoughness: usam só fatores.

## Pintura (`PaintLayerSpec`)

`createPaintMaterial` monta a camada de pintura a partir de `base.paintFinish`, `base.wrapPattern` e das cores. Acabamentos (`PAINT_FINISHES` em `contract.ts`): brilhante, metálica (flocos), perolizada, acetinada, fosca, cromo e camaleão (iridescência). Cada um define rugosidade, metalicidade, clearcoat, rugosidade do clearcoat, iridescência e intensidade de flocos. Envelopamento: liso, faixas, faixa lateral, duas cores, degradê, fibra de carbono e camuflado. A **zona** (`lower`, `upper`, `detail`) muda o desenho: as faixas cobrem capô, teto e tampa; a faixa lateral só a zona inferior. O clearcoat quase espelhado tem normal fraca: só riscos e lascas desviam o reflexo.

## Receitas de textura

| Receita | Presets | Algoritmo | Origem |
| --- | --- | --- | --- |
| `paint` | paint-solid, paint-metallic, steel-painted | casca de laranja (fbm), flocos por célula, envelopamentos, riscos, lascas de borda, ferrugem, sujeira | GLSL Studies wear/01, wear/12, metals/03 (adaptados) |
| `rubber-tread` | rubber-tire | banda por variante (sulcos + lamelas, blocos, slick), flanco mais claro | original |
| `turned-metal` | chrome, aluminum-machined, metal-dark | linhas de torneamento em V (radial no torno); variantes `cast-iron` (disco de freio: poros de fundição em areia, fosco) e `heat-tint` (ponteira: faixa de óxido de têmpera) | original; variantes de GLSL Studies metals/05 e thermal/02 |
| `plastic-grain` | plastic-trim | granulado fino | original |
| `glass` | glass-tinted | tinta + sujeira leve | original |
| `lamp-lens` | lamp-lens | prismas da lente | original |
| `honeycomb-grille` | grille-mesh | colmeia hexagonal | original |
| `fabric` | seat-fabric, interior-plastic | trama de tecido | original |
| `leather` | seat-leather | poros de couro | original |
| `flat` | lamp-emitter, interior-dark | cor sólida 4 px | — |

## Texturas do circuito

O modo Dirigir assa quatro texturas repetíveis (asfalto, grama, concreto e lombada) em `core/materials/track-textures.ts`, fora do GLB ([ADR-18](../decisoes/adr-18-modo-dirigir.md)).

## Envelhecimento (`base.wear`, `base.dirt`, `base.rust`)

- **Desgaste:** riscos direcionais e lascas nas bordas (wear/01).
- **Sujeira:** poeira de estrada que engrossa para a soleira (V 0), com tons de silte, torrões e **canais lavados pela chuva** com sedimento nas bordas (wear/09). A poeira deixa a superfície fosca (rugosidade → 0,95) e tira metalicidade.
- **Ferrugem:** frente de oxidação que sobe de baixo (wear/12) e, mais fraca, desce da borda de cima do painel (V ≥ 0,9), onde a tinta também lasca; onde há óxido, metalicidade 0 e rugosidade 0,92 (faixas do [dossiê](../research/dossie-pesquisa.md), Apêndice B.4).
- **Cavidade (Fase 4.4):** um Laplaciano da altura com 4 vizinhos (com volta em U/V) acha o fundo dos riscos e lascas; ali a rugosidade só sobe (rumo a 0,6) e a cor escurece até 30 %. A força escala com min(1, desgaste + sujeira): pintura limpa e fibra de carbono nova não mudam. Original (sem fonte portada).

## Calibração PBR (v0.4)

Valores e regras no [ADR-16](../decisoes/adr-16-convencao-pbr.md): metal binário por pixel fora da pintura (0 ou 1), metal nu com luminância linear ≥ 0,456, pintura em camadas (base + verniz com rugosidade 0,05 por padrão; flocos limitados a 0,95), pneu cinza-escuro `#2e2e30` e o mapa assado como verdade (fatores 1 no viewport e no GLB). Cromo 0,04 de rugosidade (faixa real 0,01–0,05) e couro 0,64, conforme o Apêndice B.4 do dossiê. `tests/pbr-convention.test.ts` reprova preset ou peça fora disso.

## Convenções de UV

- Loft: U = z / 2 m (repete), V = comprimento de arco da seção, **0 embaixo, 1 no topo** → sujeira e ferrugem nascem embaixo.
- Torno: U = ângulo / 2π (fecha uma volta), V = comprimento do perfil.
- Painéis: 0–1 no retângulo do contorno.
- Linha 0 da imagem = V 0 (sem `flipY`, igual ao glTF).

## Regras para novos materiais

Use a skill `.agents/skills/procedural-material-porting`. Resumo: nada de `sin()` como hash; ruído periódico em U; iluminação fora da textura; cabeçalho de origem; entrada no [registro de porte](porting-log.md) e em `THIRD_PARTY_NOTICES.md`; teste de determinismo.
