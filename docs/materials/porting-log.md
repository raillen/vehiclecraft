# Registro de porte GLSL → TypeScript

Fonte: [GLSL Studies](https://github.com/gokayfem/glsl-studies) (MIT, © 2026 Gökay Aydoğan), lido em 03/12/2026 (commit raso de `main`). Atribuição completa em [THIRD_PARTY_NOTICES](../../THIRD_PARTY_NOTICES.md).

| Estudo | Trecho aproveitado | Destino | Mudanças |
| --- | --- | --- | --- |
| `wear/lib/01_directional_scuff_scratches.glsl` | `hash(vec2)` inteiro; `noise(vec2)`; sulcos por linha com perfil gaussiano e extensão por linha | `src/core/materials/noise.ts` (`hash2`, `valueNoise`), `texture-recipes.ts` (`scratchField`) | seed explícita; `Math.imul` para uint32; sulcos periódicos em U; sem relevo/normal (só cor) |
| `wear/lib/12_rust_spread.glsl` | `fbm` de 4 oitavas; frente de oxidação por limiar de campo; franja escura na frente; cores de óxido | `noise.ts` (`fbm`), `texture-recipes.ts` (`applyWearOverlays`) | oitavas sem rotação (rotação quebraria a periodicidade); campo cresce de baixo (V) para cima com `base.rust`; hash de Hoskins **não** portado (usamos o hash inteiro) |
| `metals/lib/03_metallic_flake_clearcoat_car_paint.glsl` | ideia de flocos por célula com variação de brilho por floco | `texture-recipes.ts` (`shadePaint`, variante `metallic`) | sem GGX/Fresnel/clearcoat na textura (vão como fatores PBR); sem `fract(sin())` |

Lidos e **não** portados (são cenas SDF sem textura 2D aproveitável): `metals/lib/01_radial_turned_brushed_aluminum.glsl`, `materials/lib/11_honeycomb.glsl`. As receitas `turned-metal` e `honeycomb-grille` são código original.

Candidatos para próximas famílias: `textiles/*` (bancos, velas), `optics/01_fresnel_lens_grooves` (lentes), `electronics/*` (painéis), `wear/16_water_staining` (cascos), `ceramics/*` (vidros curvos).
