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

## Bibliotecas C++ do game (ADR-34)

Usadas hoje pelo `cpp-game-kit/` e pelo game. Versões fixadas por URL+SHA256 em `cpp-game-kit/toolchain/dependencies.cmake` (o Filament é pré-compilado e entra pela toolchain, sem vendorizar fonte). Licenças a confirmar ao adotar estão marcadas no ADR-34.

- **Filament 1.82.0** (+ gltfio) — Apache-2.0. Renderização e leitura de GLB do game. Fonte: https://github.com/google/filament
- **SDL3 3.4.22** — Zlib. Janela, entrada, gamepad, hápticos e áudio. Fonte: https://github.com/libsdl-org/SDL
- **RmlUi 6.3** — MIT. UI com interface de render própria sobre o Filament. Fonte: https://github.com/mikke89/RmlUi
- **nlohmann/json 3.12.0** — MIT. JSON dos contratos (`vehiclecraft.vehicle`/`vehiclecraft.circuit`). Fonte: https://github.com/nlohmann/json
- **Catch2 3.16.1** — BSL-1.0. Testes do núcleo de simulação. Fonte: https://github.com/catchorg/Catch2
- **FreeType** (sistema) — FTL. Fontes do RmlUi.
- **Roboto Medium** — Apache-2.0. Fonte da UI do game (`game/assets/fonts/Roboto-Medium.ttf`, licença em `game/assets/fonts/Roboto-License.txt`).
- **Roboto Regular** — Apache-2.0. Texto regular do HUD de corrida do game (`game/assets/fonts/Roboto-Regular.ttf`, obtida do repositório oficial `googlefonts/roboto`, mesma licença da Roboto Medium acima).
- **libc++ 18 / libc++abi 18** (LLVM) — Apache-2.0 com exceção LLVM. Biblioteca padrão da toolchain Clang, mesma do Filament pré-compilado.
- **Clang/LLVM 18, clang-tidy, clang-format** — Apache-2.0 com exceção LLVM. Ferramentas de build e verificação.

Fases futuras (ainda não adotadas — ver ADR-34): GameNetworkingSockets 1.6.1 (BSD-3-Clause), libdatachannel 0.25.0 (MPL-2.0, só se houver multiplayer web), bitsery 5.2.5 (MIT), Opus 1.5.2, Tracy, glm 1.0.3, Manifold 4.0.0 (Apache-2.0), OpenSubdiv 3.8.0 (TOST-1.0), meshoptimizer 1.3 (MIT), tinygltf 3.1.0 (MIT), CLI11 2.7.2, stb_image_write. Tracy, Opus, CLI11, glm e stb: **licença a confirmar ao adotar**.

## Dependências npm (runtime)

- three 0.187.0 — MIT
- lucide 1.87.0 — ISC
- manifold-3d 4.0.0 — Apache-2.0. Booleanas de sólidos fechados (motor, parte de baixo, interior), WASM; ver [ADR-35](docs/decisoes/adr-35-geometria-solida-manifold.md). Fonte: https://github.com/elalish/manifold
