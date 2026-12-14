# Third-party notices

## GLSL Studies — MIT

Algoritmos adaptados para TypeScript em `src/core/materials/noise.ts` e `src/core/materials/texture-recipes.ts` (detalhes em [docs/materials/porting-log.md](docs/materials/porting-log.md)). Estudos usados: wear/01, wear/09, wear/12, metals/01, metals/03, metals/05, metals/06, materials/15, textiles/10, thermal/02, optics/01, optics/04, urban/01, urban/02, urban/03, fungi_marine/04 (estes quatro em `src/core/materials/track-textures.ts`). Fonte: https://github.com/gokayfem/glsl-studies

```text
MIT License

Copyright (c) 2026 Gökay Aydoğan

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

Os trechos portados (hash inteiro e ruído de `wear/01`, fbm e frente de ferrugem de `wear/12`, flocos de `metals/03`, casca-de-laranja e conceito de estúdio softbox/negative-fill de `metals/06`, escovado de `metals/01`, Voronoi de couro de `materials/15`, trama têxtil de `textiles/10`, lentes Fresnel/retrorrefletor de `optics/01` e `optics/04`) não incluem o hash de David Hoskins citado no `THIRD_PARTY_NOTICES.md` original; nenhuma outra nota de terceiros se aplica.

## engine-sim — MIT

Método de síntese do som do motor portado para TypeScript em `src/core/audio/` (filtros Butterworth/one-pole/band-pass, lóbulo harmônico de came, tabela de pulsos de escape por cilindro, atraso de primário e coletor por banco, convolução particionada com resposta modal gerada da geometria do tubo, admissão por cilindro e a drenagem do pulso) e ordens de ignição conferidas nos scripts de motor do projeto (`assets/engines/atg-video-2`: 2JZ I6, GM LS V8, Ferrari F136 V8, Lexus LFA V10, V6 even-fire), para a tabela de arranjos em `src/model/powertrain/engine-layouts.ts`. Decisão e limites em [ADR-22](docs/decisoes/adr-22-som-do-motor.md). Fonte: https://github.com/ange-yaghi/engine-sim, commit `85f7c3b`, estudado em clone somente-leitura fora do worktree (nada dele foi compilado ou executado). O fork `Engine-Simulator/engine-sim-community-edition` não foi usado: o GitHub não detecta licença nele.

```text
Copyright 2022 AngeTheGreat (Ange Yaghi)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Código da mesma família de projetos

Trechos copiados ou adaptados do PropCraft (PRNG, mesh-math, registro de comandos, diagnósticos, quantizador PS1, validação, randomizador, assembly e escritor GLB) e skills do PolyCraft pertencem ao mesmo autor; o PropCraft declara licença MIT no `package.json`.

Assets de cenário da pista gerados em 13/12/2026 pelos geradores procedurais dos projetos irmãos, a pedido do mantenedor (autor dos três projetos; FloraGen e PolyCraft não registram licença nos repositórios), exportados como GLB 2.0 com mapas PBR (cor, normal e ORM) em `public/trackside/`:
- **FloraGen** (`flora-tree-oak.glb`, `flora-tree-jatoba.glb`, `flora-tree-cypress.glb`, `flora-tree-pine.glb`, `flora-tree-araucaria.glb`, `flora-tree-palm.glb`, `flora-shrub-round.glb`, `flora-shrub-hedge.glb`, `flora-grass-meadow.glb`, `flora-grass-pampas.glb`, `flora-wild-fern.glb`) com mapas PBR de casca, folhagem e flora gerados pelo `pbr-engine` / `prop-pbr` do FloraGen;
- **PropCraft** (MIT: `prop-street-light.glb`, `prop-floodlight.glb`, `prop-barrel-red.glb`, `prop-barrel-blue.glb`, `prop-barrel-yellow.glb`, `prop-bench.glb`, `prop-bin.glb`, `prop-crate-wood.glb`, `prop-crate-tote.glb`) com mapas PBR assados na CPU pelo baker de materiais do VehicleCraft;
- **PolyCraft** (`paddock.glb`, `tower.glb`, `hospitality.glb`, `media-center.glb`) com texturas PBR derivadas dos pacotes `src/assets/realistic/` do PolyCraft (reduzidas para 128 px).

Os geradores em si não foram copiados — só as saídas geradas.

## Dependências npm (runtime)

- three 0.187.0 — MIT
- lucide 1.87.0 — ISC
