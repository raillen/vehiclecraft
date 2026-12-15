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

## Dados geográficos do modo Dirigir (ADR-26)

Baixados em 14/12/2026 por `scripts/fetch-bh-streets.ts` para `docs/research/pista-bh/`. Deles derivam `src/model/play/track-layout.ts` e `src/model/play/track-buildings.ts`.

- **BHMap — Prefeitura de Belo Horizonte / Prodabel** (WFS `https://bhmap.pbh.gov.br/v2/api/idebhgeo/wfs`), camadas:
  - `MEIO_FIO_QUADRA`, `QUADRA_CTM` e `CANTEIRO_CENTRAL`;
  - `EDIFICACAO`, com as alturas estimadas por LiDAR;
  - `CURVA_NIVEL_SEGMENTADA_1M`;
  - `POSTE` e `SINALIZACAO_SEMAFORICA`.

  Licença: Creative Commons Atribuição (CC-BY), segundo o portal de dados abertos da PBH, **a confirmar** (o portal estava fora do ar na consulta). Atribuição: "Fonte: BHMap — Prefeitura de Belo Horizonte / Prodabel".
- **OpenStreetMap:** © colaboradores do OpenStreetMap, Open Database License (ODbL) 1.0, https://www.openstreetmap.org/copyright. Dele se usam o sentido único da Av. Afonso Pena, na escolha da largada, e os eixos de vias com 2+ faixas para os dashes de faixa (ADR-26).

## GLBs e imagens do modo Dirigir (ADR-26)

GLBs gerados pelos projetos irmãos do mesmo autor e restaurados para `public/trackside/` no adendo de 14/12/2026 (exportados como GLB 2.0 com mapas PBR):

- **PropCraft** (MIT): `prop-street-light.glb`.
- **FloraGen** (sem licença registrada no repositório; mesmo autor): pacotes multi-LOD `ipe/flora-tree-ipe-amarelo-lod{0,1,2}.glb` e `jacaranda/flora-tree-jacaranda-lod{0,1,2}.glb` (estilo `faceted` PBR, gerados em 14/12/2026 pelo exportador multi-LOD do FloraGen; manifesto e receita de cada espécie acompanham os GLBs). Os GLBs cartoon-cozy anteriores (`flora-tree-jatoba.glb`, `flora-tree-oak.glb`) foram removidos.

Doze texturas de fachada geradas por IA em `public/facades/` (14/12/2026), a pedido do mantenedor, no Google Flow (Nano Banana 3) pela conta dele, só por texto e sem integração ao jogo ainda; prompts, limitações e a nota sobre os termos da ferramenta estão no `README.md` do diretório.

## Dependências npm (runtime)

- three 0.187.0 — MIT
- lucide 1.87.0 — ISC
