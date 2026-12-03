# Sistema de materiais

[Docs](../README.md) · Decisão: [ADR-02](../decisoes/adr-02-materiais-cpu.md) · [Registro de porte](porting-log.md)

## Fluxo

```mermaid
flowchart LR
  GEN[Gerador: PartMaterialSpec + paint] --> BAKE[core/materials: bakeMaterialMaps]
  BAKE --> VIEW[rendering: map + normalMap + metalness/roughnessMap, clearcoat, iridescence]
  BAKE --> PNG[core/encoding/png: LZ77 + Huffman fixo] --> GLB[export/glb: 3 PNGs + KHR clearcoat/iridescence/emissive_strength]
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
| `turned-metal` | chrome, aluminum-machined, metal-dark | linhas de torneamento em V (radial no torno) | original |
| `plastic-grain` | plastic-trim | granulado fino | original |
| `glass` | glass-tinted | tinta + sujeira leve | original |
| `lamp-lens` | lamp-lens | prismas da lente | original |
| `honeycomb-grille` | grille-mesh | colmeia hexagonal | original |
| `fabric` | seat-fabric, interior-plastic | trama de tecido | original |
| `leather` | seat-leather | poros de couro | original |
| `flat` | lamp-emitter, interior-dark | cor sólida 4 px | — |

## Convenções de UV

- Loft: U = z / 2 m (repete), V = comprimento de arco da seção, **0 embaixo, 1 no topo** → sujeira e ferrugem nascem embaixo.
- Torno: U = ângulo / 2π (fecha uma volta), V = comprimento do perfil.
- Painéis: 0–1 no retângulo do contorno.
- Linha 0 da imagem = V 0 (sem `flipY`, igual ao glTF).

## Regras para novos materiais

Use a skill `.agents/skills/procedural-material-porting`. Resumo: nada de `sin()` como hash; ruído periódico em U; iluminação fora da textura; cabeçalho de origem; entrada no [registro de porte](porting-log.md) e em `THIRD_PARTY_NOTICES.md`; teste de determinismo.
