# Registro de porte GLSL → TypeScript

Fonte: [GLSL Studies](https://github.com/gokayfem/glsl-studies) (MIT, © 2026 Gökay Aydoğan), lido em 03/12/2026 (commit raso de `main`). Atribuição completa em [THIRD_PARTY_NOTICES](../../THIRD_PARTY_NOTICES.md).

| Estudo | Trecho aproveitado | Destino | Mudanças |
| --- | --- | --- | --- |
| `wear/lib/01_directional_scuff_scratches.glsl` | `hash(vec2)` inteiro; `noise(vec2)`; sulcos por linha com perfil gaussiano e extensão por linha | `src/core/materials/noise.ts` (`hash2`, `valueNoise`), `texture-recipes.ts` (`scratchTrench`) | seed explícita; `Math.imul` para uint32; sulcos periódicos em U |
| `wear/lib/12_rust_spread.glsl` | `fbm` de 4 oitavas; frente de oxidação por limiar de campo; franja escura na frente; cores de óxido | `noise.ts` (`fbm`), `texture-recipes.ts` (`applyAging`) | oitavas sem rotação (rotação quebraria a periodicidade); campo cresce de baixo (V) para cima com `base.rust`; hash de Hoskins **não** portado (usamos o hash inteiro) |
| `metals/lib/03_metallic_flake_clearcoat_car_paint.glsl` | micro-flocos metálicos de dupla escala por célula com brilho e inclinação por floco | `texture-recipes.ts` (`shadePaint`) | adaptado para UV 2D + mapa de altura/rugosidade/metalicidade; sem `fract(sin())` |
| `metals/lib/06_powder_coat_orange_peel_texture.glsl` | ondulação sutil casca-de-laranja em verniz/polímero; iluminação de estúdio com softboxes + bandeiras de preenchimento negativo | `texture-recipes.ts` (`shadePaint`, `shadePlasticGrain`), `src/rendering/viewport/viewport.ts` (`createAutomotiveStudioEnvironment`) | relevo 2D periódico para o bake CPU; estúdio montado como cena PMREM no Three.js |
| `metals/lib/01_radial_turned_brushed_aluminum.glsl` | micro-sulcos direcionais escovados/torneados com variação de rugosidade | `texture-recipes.ts` (`shadeTurnedMetal`), `material-factory.ts` (`anisotropy`) | textura 2D periódica sem cena SDF |
| `materials/lib/15_leather.glsl` | `leather_cells` (Voronoi 3×3 F2−F1 + F1 + id) e `leather_grainCells` (seixos hierárquicos com domo, vales variáveis e borda ondulada) | `noise.ts` (`voronoi2D`), `texture-recipes.ts` (`shadeLeather`) | Voronoi periódico com `hash2` inteiro; sem tooling/stamps SDF |
| `textiles/lib/10_woven_selvedge.glsl` | trama cruzada 2/2 com coroa do fio, estrias de torção e oclusão entre fios | `texture-recipes.ts` (`shadeFabric`) | padrão 2D periódico + `sheen` físico no `material-factory.ts` |
| `optics/lib/01_fresnel_lens_grooves.glsl` | ranhuras óticas dente-de-serra Fresnel para lentes de faróis | `texture-recipes.ts` (`shadeLampLens`) | perfil de altura 2D + mapa normal |
| `optics/lib/04_corner_cube_retroreflector.glsl` | grade triédrica de retrorrefletor (cubo de canto) para lanternas traseiras | `texture-recipes.ts` (`shadeLampLens`, variante `taillamp`) | 3 facetas a 120° em altura 2D + normal |

As receitas `rubber-tread`, `honeycomb-grille` e os gráficos de wrap são código original.
