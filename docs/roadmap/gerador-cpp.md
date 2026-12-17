# Roadmap — gerador de veículos em C++ (segunda parte)

> **Adiado em 15/12/2026 pelo [ADR-35](../decisoes/adr-35-geometria-solida-manifold.md):** o gerador continua em TypeScript e usa o Manifold em WASM para as peças novas. Este plano fica guardado para quando o game precisar gerar veículos no próprio processo.

**TL;DR:** portar o gerador `ground.car` de TypeScript para C++ **em paridade
parte a parte** — mesma receita, mesma malha (dentro da tolerância dos
goldens), mesmo GLB — antes de qualquer ferramenta nova de modelagem. Este
documento é o plano; nenhuma fase está iniciada.

## Como ler

Cada fase tem **condição de entrada**, **entrega**, **critério de aceite** e
**risco**. Sem critério medido, a fase não fecha. Durações não são estimadas
aqui de propósito: o custo real aparece na fase 0, quando os goldens por
parte existirem.

Referências vivas: o gerador TS em `src/generators/ground/car/` e
`src/generators/modules/`, o núcleo em `src/core/geometry/mesh-math.ts`,
`src/core/random/prng.ts` e `src/core/encoding/`, o modelo em
`src/model/families/ground/car/` e `src/model/modules/`, os goldens em
`tests/golden.test.ts`, e a decisão de loft em
[ADR-08](../decisoes/adr-08-carroceria-loft.md). A stack é a do
[ADR-34](../decisoes/adr-34-stack-cpp-filament.md).

## Métricas de paridade (valem para todas as fases)

| Métrica | Limite | Origem |
|---|---|---|
| Posição de vértice | ≤ 0,1 mm (tolerância dos goldens atuais, que quantizam a 0,1 mm) | `tests/golden.test.ts` |
| Ângulo de normal | ≤ 0,3° na pele externa (limite vigente em `tests/seam-shading.test.ts`) | ADR-08 |
| Triângulos | contagem igual onde a topologia é mantida; orçamento por LOD intacto (40k/20k/10k, ADR-08 emenda 4) | ficha de `ground.car` |
| Distância de Hausdorff | reportada onde a topologia mudar (fases 11+); nunca acima do pior desvio já aceito no golden da peça | — |
| Determinismo | bit a bit dentro do C++ (mesma entrada → mesmos bytes) e entre compiladores (Clang/libc++ contra o segundo compilador suportado) | `references/determinism.md` da skill `cpp-game-development` |
| Imagem lado a lado | captura TS × C++ das mesmas receitas, mesmas vistas, arquivada por peça | `scripts/capture.mjs` como referência de vistas |

## Fases

### Fase 0 — Goldens por parte exportados do TS

- **Entrada:** nenhuma herdada; é a primeira fase.
- **Entrega:** exportação versionada, por preset × LOD × peça, de posições,
  normais, índices, UVs, materiais (com mapas assados), pivôs e sockets — em
  formato binário simples com soma de verificação. Hoje `tests/golden.test.ts`
  guarda só o hash (FNV) de posições quantizadas + índices e dos mapas.
- **Aceite:** o exportador regenera os hashes atuais de `tests/golden.test.ts`
  a partir dos dados exportados, para os 29 presets nos 3 LODs.
- **Risco:** baixo. É leitura do gerador atual, sem tocar na geometria.

### Fase 1 — Núcleo: PRNG, hash, matemática, construtor de malha, codificação

- **Entrada:** fase 0 entregue.
- **Entrega:** em C++ e determinísticos: `src/core/random/prng.ts` (PRNG e
  sub-seeds por dono), `src/generators/shared/randomizer.ts`, a matemática de
  `src/core/geometry/mesh-math.ts`, o construtor de malha (equivalente a
  `AssetPart`/malhas de `src/generators/shared/assembly.ts`), e a codificação
  de `src/core/encoding/png.ts` + `deflate.ts` (PNG dos mapas).
- **Aceite:** testes C++ reproduzem, bit a bit, as sequências do PRNG TS para
  as mesmas sementes e os mesmos PNGs dos mapas de material da fase 0.
- **Risco:** médio. O DEFLATE bit-idêntico é a parte chata; se falhar, PNG
  equivalente (não idêntico) entra com desvio registrado — a malha não pode
  depender disso.

### Fase 2 — Schema de parâmetros, validação e migrações como dados compartilhados

- **Entrada:** fase 1.
- **Entrega:** as tabelas de `src/model/families/ground/car/schema.ts`,
  `archetypes.ts`, `tables/` (body, bumpers, roof) e dos módulos em
  `src/model/modules/` viram dados versionados lidos pelos dois geradores
  (TS e C++), com a validação de `src/model/assets/validation.ts` e as
  migrações de `migration.ts`/`parameter-schema.ts` portadas e testadas.
- **Aceite:** mesma receita (preset + parâmetros) produz o mesmo resumo de
  parâmetros nos dois geradores; receita fora de faixa dá o mesmo erro com o
  mesmo `path`; migração de `generatorVersion` antiga produz a mesma receita.
- **Risco:** médio. Schema como dado compartilhado muda o TS também — fazer
  com o golden da fase 0 como rede.

### Fase 3 — Rodas e freios (`wheel-set`)

- **Entrada:** fases 1–2.
- **Entrega:** `src/generators/modules/wheel-set.ts` (542 linhas: pneu com
  talão, aro por estilo, disco/pinça, calota) e o torno de
  `src/generators/shared/lathe.ts` que ele usa.
- **Aceite:** paridade nas peças `wheel.*`/`brake.*` de todos os presets:
  posição ≤ 0,1 mm, normal ≤ 0,3°, mesma contagem de triângulos.
- **Risco:** baixo-médio. Peças de revolução são o caso mais fechado do
  gerador; serve de prova do caminho (receita → malha → golden).

### Fase 4 — Estações e loft da carroceria, painéis

- **Entrada:** fase 3 em paridade.
- **Entrega:** `src/generators/shared/loft.ts`, `panel.ts`, `polygon.ts`,
  `seam-normals.ts`, `surface-probe.ts`, `mesh-cut.ts`, `sweep.ts`, mais
  `src/generators/ground/car/sections.ts`, `crown.ts`,
  `body/lower-loft.ts`, `body/build.ts`, `body/greenhouse.ts`,
  `body/panels.ts` e `features/body-panels.ts` — com as decisões do ADR-08
  (estações por flecha, normais por ângulo e soldadas, coroa como curva).
- **Aceite:** paridade em `body.lower`, `body.greenhouse` e nos painéis
  (capô, portas, tampas) nos 29 presets × 3 LODs, incluindo os testes de
  perfil do vinco e da coroa (`tests/crease-profile.test.ts`,
  `tests/crown-profile.test.ts`) reescritos contra o C++.
- **Risco:** **alto**. É o coração do gerador (ADR-08 tem cinco emendas de
  calibração numérica). Qualquer diferença de arredondamento em estação vira
  fresta ou dobra errada; a tolerância de 0,1 mm é justa, não folgada.

### Fase 5 — Vidros, luzes e detalhes

- **Entrada:** fase 4.
- **Entrega:** `src/generators/modules/glazing.ts`, `lights.ts`,
  `lights-bar.ts`, `lights-optics.ts`, `lights-tail.ts`, `lights-popup.ts`,
  `src/generators/ground/car/lamp-cuts.ts` e `details/` inteira (fascia,
  grille, bumpers, fenders, mirrors, handles, aero, hood, hardware, rear,
  special, bumper-profile) com `features/` correspondente, sobre
  `sockets.ts` do carro.
- **Aceite:** paridade por peça, incluindo os cortes de lâmpada no loft
  (recorte exato, sem booleana) e os pop-ups com pivô `headlamps`.
- **Risco:** médio-alto. Depende do loft da fase 4 e de muitos encaixes por
  sonda de superfície (`surface-probe.ts`, ADR-12).

### Fase 6 — Interior

- **Entrada:** fase 5.
- **Entrega:** `src/generators/modules/seating.ts`,
  `src/generators/ground/car/interior/build.ts`, `cabin-shell.ts`,
  `floor-wells.ts`, `dash.ts`, `steering.ts` e `features/interior.ts`.
- **Aceite:** paridade em bancos, painel, assoalho e caixas de roda vedados,
  nos presets com interior visível (portas e tetos abertos).
- **Risco:** médio. Geometria mais "de caixa" que o loft, mas com vedação
  total exigida (sem vão) em três LODs.

### Fase 7 — Materiais e bake de textura

- **Entrada:** fases 4–6 (malhas estáveis para assar em cima).
- **Entrega:** porte de `src/core/materials/noise.ts` e
  `src/core/materials/texture-recipes.ts` (e `track-textures.ts` onde o carro
  o usa), na CPU como manda o ADR-02, com atribuição já registrada em
  `THIRD_PARTY_NOTICES.md` (GLSL Studies, MIT).
- **Aceite:** mapas assados bit-idênticos aos do golden de materiais de
  `tests/golden.test.ts` nos 29 presets (hoje medidos a 32 px no teste;
  produção a 512 px conferida por imagem lado a lado).
- **Risco:** médio. Ruído procedural é sensível a qualquer troca de operação;
  o porte tem de ser operação a operação, com vetor dourado por receita
  (wear, metals, textiles, thermal, optics).

### Fase 8 — Exportação GLB e metadados do contrato

- **Entrada:** fase 7.
- **Entrega:** `src/export/glb.ts` e `serialize.ts` portados (GLB 2.0 com
  pivôs, animações de `src/generators/shared/animation.ts`, extensões de
  material do ADR-16), `src/generators/shared/drive-motion.ts`, e a emissão
  dos JSON do contrato: `vehiclecraft.vehicle` v1 e `vehiclecraft.circuit`
  v1, com `src/export/game-contract.ts` como referência do formato.
- **Aceite:** o GLB C++ carrega no Filament (`gltfio`) e no Three.js com a
  mesma hierarquia/pivôs do TS; o JSON do contrato validate nos dois lados;
  teste de round-trip da receita verde nos dois geradores.
- **Risco:** médio-alto. Escritor GLB é onde divergência silenciosa mora
  (ordenação de nós, quantização, extensões). Comparar por leitura de volta,
  não por diff de bytes do arquivo.

### Fase 9 — Todos os presets e LODs em paridade

- **Entrada:** fases 3–8 verdes por peça.
- **Entrega:** suíte de paridade completa: 29 presets × 3 LODs × todas as
  peças, com as métricas da tabela acima, rodada contra os goldens da fase 0
  (atualizados só quando a fase 11 autorizar mudança de geometria).
- **Aceite:** zero peça fora da tolerância; relatório por peça com a pior
  métrica; imagens lado a lado arquivadas.
- **Risco:** médio. O risco é soma: peças que passam sozinhas podem falhar
  juntas quando sockets e sondas cruzam (docker de porta × painel, etc.).

### Fase 10 — Troca peça a peça, com o TS como referência até o fim

- **Entrada:** fase 9 verde.
- **Entrega:** chave de geração por peça (padrão liga/desliga por parte da
  peça): cada peça sai do C++ quando a sua paridade estiver verde por
  preset, e do TS até lá. O TS continua sendo a referência que gera o golden.
- **Aceite:** gerar o carro inteiro só com peças C++ reproduz o GLB da fase 9
  dentro das mesmas métricas; depois, remover o caminho TS por peça (uma por
  vez, com o golden regravado e justificado no CHANGELOG).
- **Risco:** baixo-médio. É a fase de aposentadoria, não de invenção; o risco
  é pressa — peça sem paridade medida não troca.

### Fase 11 — Só então: ferramentas novas de modelagem

- **Entrada:** fase 10 (paridade total sem elas).
- **Entrega:** onde mudarem geometria, com ADR próprio e goldens novos:
  Manifold 4.0.0 (malhas fechadas; booleana de verdade onde o loft não
  alcança), OpenSubdiv 3.8.0 (subdivisão de superfícies), meshoptimizer 1.3
  (compressão/LOD), tinygltf 3.1.0 (leitura/escrita GLB), `glm` 1.0.3 em
  `double` onde a matemática própria da fase 1 virar gargalo. Licenças:
  Manifold Apache-2.0, meshoptimizer/tinygltf MIT, OpenSubdiv TOST-1.0;
  glm e stb **a confirmar ao adotar** (ADR-34).
- **Aceite:** paridade re-medida com as métricas da tabela; onde a topologia
  mudar, Hausdorff reportado e aprovado explicitamente; determinismo bit a
  bit dentro do C++ mantido.
- **Risco:** alto por desenho — é a fase que muda a geometria. Por isso vem
  depois da paridade, nunca antes.

### Fase 12 — UI do estúdio por último

- **Entrada:** fase 10 (gerador C++ gerando sozinho). A fase 11 pode andar
  em paralelo a esta, sem bloquear.
- **Entrega:** a interface do VehicleCraft Studio em volta do gerador C++
  (cards de parte, viewport, comandos `src/agent/commands.ts` como cliente),
  reusando o layout aprovado documentado no `AGENTS.md`.
- **Aceite:** mesmos comandos, mesmos diagnósticos em português, mesma
  exportação; o estúdio web TS continua funcionando até a troca ser aprovada.
- **Risco:** médio. UI é onde escopo infla; o contrato (fase 8) é que manda.

## Tabela peça × arquivos TS × dependências × dificuldade × estado

| Peça | Arquivo(s) TS | Depende de | Dificuldade | Estado |
|---|---|---|---|---|
| PRNG e sorteio | `src/core/random/prng.ts`, `src/generators/shared/randomizer.ts` | — | baixa | não iniciado |
| Matemática e malha base | `src/core/geometry/mesh-math.ts`, `src/generators/shared/assembly.ts`, `build-context.ts` | PRNG | média | não iniciado |
| Codificação PNG/DEFLATE | `src/core/encoding/png.ts`, `deflate.ts` | — | média | não iniciado |
| Schema e validação | `src/model/assets/parameter-schema.ts`, `validation.ts`, `migration.ts`, `src/model/families/ground/car/schema.ts` + `tables/` | dados da fase 2 | média | não iniciado |
| Loft, torno, varredura | `src/generators/shared/loft.ts`, `lathe.ts`, `sweep.ts`, `panel.ts`, `polygon.ts` | malha base | alta | não iniciado |
| Normais e emendas | `src/generators/shared/seam-normals.ts` | loft | alta | não iniciado |
| Sonda e corte | `src/generators/shared/surface-probe.ts`, `mesh-cut.ts` | loft | alta | não iniciado |
| Carroceria (estações, coroa, cabine) | `src/generators/ground/car/sections.ts`, `crown.ts`, `body/` | loft, normais | alta | não iniciado |
| Painéis (portas, capô, tampas) | `body/panels.ts`, `features/body-panels.ts`, `features/door-hardware.ts` | carroceria, sonda | alta | não iniciado |
| Rodas e freios | `src/generators/modules/wheel-set.ts` (+ `lathe.ts`) | torno | baixa-média | não iniciado |
| Vidros | `src/generators/modules/glazing.ts` | painéis (`sockets.ts`) | média-alta | não iniciado |
| Luzes | `src/generators/modules/lights*.ts`, `src/generators/ground/car/lamp-cuts.ts` | carroceria | média-alta | não iniciado |
| Detalhes (grade, para-choques, aero, retrovisores, maçanetas) | `src/generators/ground/car/details/`, `features/` | carroceria, sonda | média | não iniciado |
| Interior e bancos | `src/generators/modules/seating.ts`, `src/generators/ground/car/interior/` | painéis | média | não iniciado |
| Materiais e bake | `src/core/materials/noise.ts`, `texture-recipes.ts` | malhas | média | não iniciado |
| Animação e movimento | `src/generators/shared/animation.ts`, `drive-motion.ts` | pivôs dos painéis/rodas | média | não iniciado |
| Exportação GLB e contrato | `src/export/glb.ts`, `serialize.ts`, `game-contract.ts` | todas as peças | média-alta | não iniciado |
| Presets e sorteio coerente | `src/model/presets.ts`, `src/model/families/ground/car/archetypes.ts` (ADR-10) | schema | média | não iniciado |

## O que este roadmap não promete

- Nenhuma data: cada fase termina quando a métrica bate, não no calendário.
- Nenhuma geometria nova antes da fase 11: ferramenta nova antes da paridade
  destruiria a referência que prova o porte.
- O estúdio web atual não é desligado em nenhuma fase: ele é a referência
  viva até a fase 12 ser aprovada.
