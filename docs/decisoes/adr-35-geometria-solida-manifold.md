# ADR-35 — Geometria sólida no TS com Manifold (motor, parte de baixo e interior); gerador C++ adiado

- **Status:** aceita (15/12/2026). O spike foi medido (ver "Evidência"), e a primeira peça (colmeia da grade, `generatorVersion` 23) está integrada com inicialização nas bordas e golden (ver "Emenda 1").
- **Data:** 15/12/2026
- **Adia:** o item 2 do [ADR-34](adr-34-stack-cpp-filament.md) (gerador em C++). O game em C++ segue igual e consome só o contrato GLB + JSON.
- **Complementa:** [ADR-08](adr-08-carroceria-loft.md) (a carroceria continua em loft e sem booleanas) e [ADR-11](adr-11-estilos-portas-paineis.md) (painéis recortados do loft).
- **Revisar se:** o mesmo bloco der hash diferente em outra plataforma (ARM, Windows, macOS) ou em outra versão do Manifold; os 245 KB comprimidos pesarem no carregamento do estúdio; ou o game passar a precisar gerar veículos dentro do próprio processo.

## Contexto

O mantenedor decidiu os próximos passos de modelagem (15/12/2026):

- tipos novos de porta;
- interior profundo (painel, forros de porta, console, pedaleira — ver "Edição Profunda de Interiores" no [ROADMAP](../../ROADMAP.md));
- **motor** modelado;
- **parte de baixo** do carro (assoalho, subchassi, braços de suspensão, escapamento, tanque).

Hoje o gerador faz malha com três ferramentas próprias: loft (`src/generators/shared/loft.ts`), sweep/lathe e o recorte por prisma de `mesh-cut.ts`. O recorte só aceita contorno **convexo**. O LOD vem de **regenerar** com menos estações, não de simplificar. Motor e peças de baixo são sólidos mecânicos fechados, com furos e uniões: é o caso clássico de booleanas, que essas ferramentas não fazem.

O ADR-34 colocava Manifold, OpenSubdiv e meshoptimizer só na **fase 11** do porte para C++, depois de dez fases de paridade com o TS. O `manifold-3d` do npm é o **mesmo código C++ compilado para WASM**, então a capacidade pode chegar já, sem portar o gerador.

## Decisão

1. **O gerador continua em TypeScript.** O item 2 do ADR-34 fica adiado. Motivo: as capacidades novas existem em TS hoje, e o contrato GLB + JSON já desacopla o game do gerador.
2. **Manifold 4.0.0** (`manifold-3d`, Apache-2.0, versão fixa) é usado nas **peças novas fechadas**: motor, peças da parte de baixo com furo e sólidos do interior.
   - **A carroceria não muda.** Ela é uma casca aberta (ADR-08), e o Manifold só opera em sólidos fechados.
   - **Toda versão nova do Manifold é mudança de geometria:** pede bump de `generatorVersion` e regeneração dos goldens.
3. **Inicialização nas bordas.** O WASM só carrega de forma assíncrona, e o `generate` do registro é síncrono. Por isso, quem chama (boot do estúdio, setup dos testes, scripts de CLI, Dirigir) carrega o Manifold **uma vez** e o **injeta** no gerador. O núcleo do gerador continua sem importar o WASM diretamente. O campo exato do contrato é decidido na primeira família que usar, em emenda a este ADR.
4. **Subdivisão:** primeiro a suavização do próprio Manifold (na 4.0: `calculateNormals(ânguloVivo)` → `smoothByNormals()` → `refine(n)`; o `smoothOut` de versões antigas não existe mais), que o spike provou determinística. Catmull-Clark próprio em TS só se uma peça precisar de topologia de quads (malha de controle editável), o que a suavização do Manifold não entrega: ela só produz triângulos. **OpenSubdiv não**, porque não tem build oficial em JS.
5. **meshoptimizer 1.3** (MIT) entra **só no export** (ordem para cache da GPU, quantização, `EXT_meshopt_compression`). Ele é instalado quando o passo de export for implementado, com evidência própria nesta mesma ADR. O LOD continua por regeneração, e as peças escondidas (motor com capô fechado, parte de baixo) são **omitidas** nos LODs baixos em vez de simplificadas.

## Evidência (15/12/2026)

**Spike:** um bloco de motor de 4 cilindros, feito do bloco menos 4 furos, unido ao cabeçote menos 4 furos de vela e à polia. Depois ele é suavizado (`calculateNormals(75°)` → `smoothByNormals()` → `refine(2)`): as quinas de 90° continuam vivas e as bordas mais rasas arredondam. Código em `scripts/spikes/manifold-engine-block.ts`. O hash é FNV-1a sobre os **bits exatos** de cada posição Float32 mais os índices, e também sobre as posições quantizadas a 0,1 mm, como em `tests/golden.test.ts`.

| Ambiente (mesma máquina Linux x86_64) | Init WASM | Bloco (mediana de 50) | Hashes distintos em 50 execuções | Hash exato | Triângulos / vértices |
|---|---|---|---|---|---|
| Node v26.15.0 (V8) | 17 ms | 11,5 ms | 1 | `cb8efd0e` | 1740 / 880 |
| Chrome headless 159 (V8) | 30 ms | 11,6 ms | 1 | `cb8efd0e` | 1740 / 880 |
| Firefox headless 162 (SpiderMonkey) | 37 ms | 15 ms | 1 | `cb8efd0e` | 1740 / 880 |

Bloco **suavizado** (booleanas + suavização, mediana de 50):

| Ambiente | Bloco | Hashes distintos em 50 execuções | Hash exato | Triângulos |
|---|---|---|---|---|
| Node v26.15.0 | 21,5 ms | 1 | `fd444ebc` | 6960 |
| Chrome headless 159 | 23,5 ms | 1 | `fd444ebc` | 6960 |
| Firefox headless 162 | 27 ms | 1 | `fd444ebc` | 6960 |

- **Bit a bit igual** nos três motores, inclusive em um motor JavaScript diferente (SpiderMonkey). O volume é o mesmo até a última casa (0,04720787048437013 m³).
- **Tamanho:** `manifold.wasm` tem 602 KB (225 KB em gzip) e `manifold.js` tem 87 KB (20 KB em gzip). Não há threads nem `SharedArrayBuffer`, então não é preciso COOP/COEP.
- **`vite build` do projeto:** o Manifold empacota (o WASM sai como asset de 602 KB pelo import `manifold-3d/manifold.wasm?url`, passado em `locateFile`), e o pacote gerado roda no Chrome com os mesmos hashes `cb8efd0e`/`fd444ebc`. O build avisa que `node:module` vira um stub vazio no navegador. É esperado: o `manifold.js` só usa esse import no Node.
- **Genus −4 está correto:** o cabeçote fecha os 4 cilindros, que viram 4 cavidades internas.
- **Comandos:**
  - `npx tsx scripts/spike-manifold.ts --runs 50`: a linha do Node.
  - Bundle com esbuild (`--platform=browser --external:'node:*'`) servido localmente e aberto em `google-chrome --headless=new` e `firefox --headless`: as outras duas linhas (harness fora do repositório).

## Alternativas rejeitadas

| Alternativa | Por que não |
|---|---|
| Portar o gerador inteiro para C++ agora (ADR-34, item 2) | Dez fases de paridade (cerca de 30 mil linhas) antes da primeira booleana. A mesma biblioteca já roda em TS. |
| OpenSubdiv por porte WASM da comunidade (`@nasedkinpv/opensubdiv-wasm` 0.3.0) | Um mantenedor e versão 0.x. Catmull-Clark em quads fechados cabe em código próprio, determinístico e sem dependência. |
| Fechar a casca do loft para aplicar booleanas na carroceria | Muda o ADR-08 e todos os goldens da carroceria sem necessidade: as peças novas são separadas. |
| Só estender o `mesh-cut` para contornos não convexos | Serve para recortes na casca (portas, janelas), e continua valendo para isso. Não une nem fura sólidos. |
| CSG em JS puro (por exemplo, `three-bvh-csg`) | Não garante saída fechada nem tem a robustez de predicados do Manifold. O determinismo não foi provado. |

## Consequências e limites

- **Malha sem normais nem UVs.** O Manifold devolve posições e triângulos com vértices compartilhados. As peças precisam de normais com ângulo limite (arestas vivas no motor) e de UV própria (projeção por caixa, por exemplo) antes de virar `MeshData`.
- **Memória do WASM:** todo objeto do Manifold precisa de `delete()`. A integração usa um helper com `try/finally`, como o spike, para não vazar o heap.
- **Cavidades internas** são geometria invisível. Na peça real, a modelagem evita selar o que ninguém vê (ou remove a cavidade).
- **Bundler:** o `manifold.js` tem um `import("node:module")` protegido para o Node. Com esbuild ele foi tratado como externo, e no vite vira stub com aviso. Os dois rodam no navegador. Na integração, o carregamento deve ser preguiçoso (só quando uma peça sólida for gerada), para não pesar a abertura do estúdio.
- **Suavização só em triângulos:** `refine(n)` multiplica os triângulos por cerca de n² (1740 → 6960 com n=2). Entra no orçamento por LOD como qualquer peça, e o n cai nos LODs baixos.
- **Não verificado:** ARM, Windows e macOS; versões futuras do Manifold; peças maiores que o bloco do spike.

## Emenda 1 — integração: núcleo nas bordas e grade em colmeia (15/12/2026)

**Contrato escolhido (fecha o item 3 da decisão):**

- `src/generators/shared/solid.ts` guarda **um núcleo por processo**. A borda chama `await loadSolidKernel(wasmUrl?)` uma vez; a peça chama `requireSolidKernel()`, que lança erro didático em português se a borda esqueceu de carregar.
- **Bordas:** `src/main.ts` (boot do estúdio, URL de `manifold-3d/manifold.wasm?url`), `tests/setup-solid-kernel.ts` (via `tsx --import` no `npm test`), `scripts/measure.ts` e `scripts/export-game-assets.ts` (top-level await).
- **Por que não injetar pelo `BuildContext`:** mudaria o contrato do registro e as 22+ chamadas de `createStudioAgent()`. O `generate` segue síncrono e o registro não muda. O núcleo é imutável depois de carregado, então o estado global não afeta o determinismo.
- **Carregamento no boot, não preguiçoso:** a grade em colmeia aparece já no primeiro carro gerado, então a carga preguiçosa só adiaria o custo (init de ~30 ms no Chrome, WASM de 602 KB / 229 KB em gzip).
- `withSolidScope(build)` chama `delete()` em todo handle registrado, mesmo com exceção. `solidToFrameMesh(sólido, frame)` gera normais por ângulo vivo (40°) com `calculateNormals` e UV planar pela caixa do sólido, e descarta triângulos de área zero.

**Primeira peça:** `grille.insert` com `car.grilleStyle = mesh` no LOD 0 vira uma placa com furos hexagonais. A placa é recortada em `CrossSection` e simplificada em 0,3 mm, para não deixar lascas na borda. Atrás dela entra a peça nova `grille.radiator` (material `interior-dark`), recuada 55 mm.

- **LOD 1 e 2 mantêm a placa com textura:** a colmeia custava ~2900 triângulos e estourava o orçamento de 20 000 do LOD 1 no `car.evo-sedan` (20 087).
- **Versão:** `CAR_GENERATOR_VERSION` 22 → 23.

**Evidência:**

- `tests/solid.test.ts`: 6 testes (escopo apaga os handles, sentido anti-horário, cubo com normais e UV, colmeia só no LOD 0, determinismo).
- Golden `car-geometry.json`: `grille.insert` mudou e `grille.radiator` apareceu no LOD 0 de 9 presets. `materials.json` mudou por causa da versão.
- `npm run build` verde: `manifold-*.wasm` 601,95 kB (229,18 kB em gzip) e `manifold-*.js` 47,02 kB.
- Estúdio no Chrome: `car.hot-hatch` com `grille.insert` de 2912 triângulos e `grille.radiator` de 16, sem erro no console, e os furos visíveis na captura.

**Não verificado:** ARM, Windows e macOS continuam pendentes, como no spike.

**Próximos consumidores (ordem do mantenedor):** rodas (módulo `wheel-set`, usado só por `ground.car`; feito em 16/12/2026, ver "Nota — rodas") e para-choques (furos de farol de neblina e saídas de escapamento).

## Nota — rodas (`wheel-set` v8, `generatorVersion` 24, 16/12/2026)

O segundo consumidor usa só `CrossSection`, sem booleana 3D: raios + disco do cubo + anel externo somados em 2D, filete nos cantos côncavos por `offset(+f)` seguido de `offset(−f)` (arredonda só o que é côncavo) e `Manifold.extrude` na profundidade dos raios. Como na grade, só o LOD0 usa o núcleo; LOD1/2 mantêm os raios soltos pelo orçamento. Detalhes e números: [ficha `wheel-set`](../vehicles/modules/wheel-set.md).

## Nota — para-choques (`generatorVersion` 25, 16/12/2026)

Terceiro consumidor e primeira booleana 3D sobre uma malha que já existia: `carveMesh(mesh, cuts)` (`src/generators/shared/solid.ts`) importa uma malha fechada em espaço-mundo (solda os vértices coincidentes com `Mesh.merge()`), subtrai prismas (contorno num `SurfaceFrame`, do `floor` para fora) e devolve `MeshData`. As UVs da malha original atravessam a booleana como propriedades de vértice (canais 6–7; os canais 3–5 recebem as normais de `calculateNormals`); as paredes novas ganham UV planar (x, y) do mundo. Se a malha não for fechada, o Manifold recusa (`Not manifold`) e o erro sobe: a casca varrida do para-choque é fechada (perfil fechado e tampas). Mesma regra das outras peças: só LOD0. Detalhes: [ficha `ground.car`](../vehicles/families/ground.car.md).
