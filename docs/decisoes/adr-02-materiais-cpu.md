# ADR-02 — Materiais procedurais na CPU, com bake na exportação

- **Status:** aceita (evidência: `tests/export-and-materials.test.ts`; captura WebGL SwiftShader em 03/12/2026 mostrando as mesmas texturas no viewport)
- **Revisar se:** um bake (3 mapas) passar de 150 ms **na resolução que o app usa** (até 256 px; ver o adendo de 12/12/2026), ou um estilo exigir efeito dependente de luz/vista que não possa ser assado.

## Contexto

O [GLSL Studies](https://github.com/gokayfem/glsl-studies) (MIT) é a referência de algoritmos de textura e material. Os estudos são **fragment shaders GLSL ES 3.00** que renderizam uma cena inteira (câmera, luz, SDF) — não funções de material isoladas. O gerador do VehicleCraft precisa ser determinístico e headless, testável sem GPU, como as `CanvasTexture` do PropCraft.

## Alternativas

| Critério | (a) Portar para TS, CPU | (b) Shaders só no rendering, bake no export | (c) Híbrido |
| --- | --- | --- | --- |
| Determinismo | Total: hash inteiro com `Math.imul`, bit-idêntico em qualquer motor JS | Depende do driver/GPU; `fract(sin())` varia entre GPUs | Viewport e arquivo podem divergir |
| Teste headless | `node --test` compara pixels | Exige GPU ou SwiftShader no CI | Metade testável |
| GLB | PNG embutido direto do mesmo buffer | Precisa renderizar para textura no export (WebGL obrigatório para exportar) | Dois caminhos de bake |
| Performance | ~1–5 ms por textura 256² no Node; cache por chave | Melhor em tempo real | Melhor viewport, pior manutenção |
| Retro PS1 | 64² + RGB555 + dithering na própria CPU (porta do quantizador do PropCraft) | Possível, mas não exportável sem bake | — |

## Decisão

**(a) CPU.** Os algoritmos são portados para `src/core/materials/` (`noise.ts`, `texture-recipes.ts`) e produzem RGBA8 determinístico a partir de `(receita de textura, variante, cor, desgaste, sujeira, ferrugem, seed, resolução do estilo)`. O viewport (`src/rendering/materials/material-factory.ts`) e o exportador GLB (`src/export/glb.ts`) consomem **o mesmo buffer**; o GLB embute PNG gerado por um encoder headless (`src/core/encoding/png.ts`, com a compressão em `deflate.ts`).

Regras do porte:

- Sem hash com `sin()`; usar o hash inteiro do estudo `wear/01` (portado com `Math.imul`).
- Ruído periódico em U (a textura repete ao longo da peça sem costura).
- Iluminação **não** é assada: rugosidade, metalicidade e clearcoat vão como fatores PBR.
- Cada arquivo portado leva cabeçalho de origem; atribuição em `THIRD_PARTY_NOTICES.md`; registro em [porting-log](../materials/porting-log.md).

## Consequências

- Testes comparam pixels e verificam quantização RGB555.
- O GLB cresce com as texturas. O PNG é comprimido por código próprio (LZ77 + Huffman dinâmico, um bloco por imagem: atalho registrado em `deflate.ts`), porque o núcleo não depende de zlib nem de API do navegador.
- Efeitos que dependem de vista (flop metálico, Fresnel do verniz) ficam a cargo do `MeshPhysicalMaterial`/glTF, não da textura.
- WebGPU/TSL não é adotado (ver ADR-04).

## Reversão

Se for preciso efeito de vista na textura, adicionar um shader **opcional** no rendering, mantendo o bake da CPU como fonte da verdade da exportação (vira opção c com regra explícita de qual prevalece).

## Adendo — efeito de viewport PS1 (11/12/2026, Fase 4.6)

O estilo `retro-ps1` pedia dois traços que o bake não carrega: **vértices presos à grade da tela** e **UV afim** (textura que "nada" com a câmera). Os dois dependem da vista, então caem no gatilho de revisão acima e seguem a regra de reversão: um shader **opcional, só no viewport**.

- **Regra de precedência:** a exportação continua sendo o bake da CPU (texturas 64 px RGB555, dither 4×4, filtro nearest, geometria exata). O shader nunca entra no GLB; ele só muda como o viewport desenha.
- **Como funciona** (`src/rendering/materials/ps1-viewport.ts`, via `onBeforeCompile`): depois de `project_vertex`, `gl_Position.xy/w` é arredondado para uma grade de 240 linhas (o passo horizontal segue o aspecto da câmera). Para o UV afim, o vertex multiplica `vMapUv` por `w` e o fragment divide de volta. Isso funciona porque o WebGL2 não tem `noperspective`. Os materiais PS1 compartilham um programa (`customProgramCacheKey = 'ps1-viewport'`) e perdem os mapas PBR e o verniz.
- **Evidência:** `tests/ps1-viewport.test.ts` (3/3) aplica o patch no shader físico do three.js 0.187. O teste também recusa um shader sem âncora, em vez de compilar pela metade. No navegador (SwiftShader), 6 programas de vértice levam `ps1Grid` e 6 de fragmento levam `vMapUv / vPs1W`, sem erro de compilação. Um A/B do mesmo quadro com e sem o patch (640×480, `car.retro-ps1`, três-quartos) muda 23,5 % dos pixels, 2,25 % com diferença forte (> 60 de 255). Captura: [ps1-viewport-2026-12-11.png](../research/capturas/ps1-viewport-2026-12-11.png).
- **Limites:** sombras e profundidade usam os materiais de sombra do three.js, então não são presos à grade. Não há render target de 320×240 (a grade só emula essa resolução). O tremido dos vértices aparece sobretudo com a câmera em movimento, não em captura parada.

## Adendo — orçamento do bake (12/12/2026, Fase 4.5)

O gatilho de 150 ms disparou: a 512 px, todos os presets medidos antes da mudança passavam dele, menos a lente de farol. O trabalho foi otimizar **sem mudar um único pixel**: `tests/golden.test.ts` passa com os goldens antigos.

| Preset (512 px, 3 mapas) | Antes (ms) | Depois (ms) |
| --- | --- | --- |
| `metal-dark` (disco de ferro fundido) | 343 | **211** |
| `seat-leather` | 320 | **202** |
| `plastic-trim` | 258 | 149 |
| `paint-solid` | 229 | 121 |
| `glass-tinted` | 180 | 100 |
| `lamp-lens` | 33 | 29 |

Só depois: `interior-plastic` 148, `seat-fabric` 132, `rubber-tire` 121, `steel-painted` 117, `chrome` 111, `aluminum-machined` 110. Medido com `npx tsx scripts/measure.ts`, uma máquina, sem repetição estatística.

**Decisão: a CPU continua, e o limite passa a valer na resolução de uso.** O app nunca assa a 512 px. `createTextureBakeInput` limita couro, tinta, tecido, borracha, colmeia e lente a 256 px, e o resto a 128 px. Nessa resolução, o bake mais lento do carro padrão (couro) leva 50 ms, e os 50 materiais distintos somam cerca de 0,7 s. `metal-dark` e `seat-leather` passam de 150 ms só no teste de estresse, porque avaliam dois Voronoi por texel.

- **O que mudou:** a poeira de chuva calcula cada linha uma vez e pula as trilhas sem gota; `hash2` reaproveita as parcelas de coluna, linha e semente; o exportador assa cada chave distinta uma vez (50 bakes em vez de 55).
- **PNG:** Huffman dinâmico no lugar do fixo, e RGB em vez de RGBA quando todo pixel é opaco.
- **Rejeitado, medido:** podar células distantes do Voronoi (sem ganho); guardar a grade do Voronoi (~5 % por 40 linhas e estado global); tabelar o ruído de valor (~10 % mais lento).
- **Não feito:** oitavas reduzidas em LOD ≥ 1. Os três LODs usam a mesma textura do cache; oitavas por LOD dariam três bakes no lugar de um.
