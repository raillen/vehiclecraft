# Roadmap | VehicleCraft

Estado: **F0 + P0 (`ground.car`: 5 carrocerias, 2–5 portas, animação e pinturas) entregues em 03/12/2026 (v0.2.0)**, aguardando revisão do mantenedor. Catálogo e prioridades: [docs/vehicles](docs/vehicles/README.md). Só marque caixas com evidência (teste, build, captura).

## F0 — Fundação

- [x] Contratos: receita, resultado, pivôs nomeados, sockets, eixos, diagnósticos (`src/model/assets/contract.ts`).
- [x] Schema em 3 camadas com composição explícita e overrides que só estreitam (ADR-01) — `tests/schema-and-validation.test.ts`.
- [x] PRNG e sub-seeds isoladas por dono — `tests/determinism.test.ts`.
- [x] Motores: loft de estações, torno, painel/contorno, assembly com conversão de pivô/eixo/escala.
- [x] Materiais na CPU portados do GLSL Studies + bake PNG no GLB (ADR-02) — `tests/export-and-materials.test.ts`.
- [x] Registro de 27 comandos (inclui `pose.get|set|reset`) com teste de sucesso e erro — `tests/commands.test.ts`.
- [x] Gates de arquitetura: camadas, ciclos, famílias isoladas, módulos sem família, geradores headless — `tests/architecture.test.ts`.
- [x] UI no padrão visual do PropCraft (comparada com a demo): pílulas flutuantes, painel "Personalização" com abas, temas claro/escuro, **cards de parte** com miniatura offscreen + cache + ícone SVG, teclado; fallback sem WebGL.
- [ ] UI: salvar presets do usuário, exportar OBJ e Viewer HTML (existem no PropCraft, fora do slice).
- [x] Exportação GLB 2.0 + receita JSON com round-trip.
- [ ] Bridge MCP stdio fino sobre o registro (como no PropCraft).
- [ ] Workflow de CI + GitHub Pages (`base: './'` já configurado).
- [ ] Script versionado de verificação WebGL (Playwright + SwiftShader) e regressão visual.
- [ ] Migração de receitas entre `generatorVersion`.
- [x] Compressão do PNG (LZ77 + Huffman fixo, ~7×); GLB do carro padrão em ~6,5 MB com 3 mapas por material (medido em 03/12/2026). Huffman dinâmico e redução de resolução ficam como otimização.

## P0 — `ground.car`

- [x] 68 parâmetros (30 próprios + 38 herdados), 14 presets, LOD0–2 dentro do orçamento (36k/18k/9k; medido ≤ 22,2k/11,8k/6,4k).
- [x] Hatch, sedã/cupê, perua, SUV e picape; 2, 3, 4 e 5 portas com paridade pela tampa traseira (ADR-11).
- [x] Portas, capô, porta-malas/tampa/caçamba e teto solar como painéis com pivô; interior e bancos visíveis (ADR-09, ADR-11).
- [x] 7 canais de luz (+ neblina) e 14 clipes padrão; aba "Animação" e comandos `pose.*`.
- [x] 7 acabamentos de pintura e 7 envelopamentos; mapas de cor, normal e metallicRoughness no viewport e no GLB.
- [x] Sorteio coerente por carroceria e época (ADR-10): 200 receitas × 3 LODs sem erro de geometria.
- [x] Uso real de `wheel-set`, `lights`, `glazing`, `powertrain`, `seating`.
- [x] Verificação visual WebGL via Chrome headless + SwiftShader (o navegador embutido do ambiente não tem WebGL).
- [ ] Revisão estética e de proporções pelo mantenedor.
- [ ] Janelas laterais fixas (quarter) com furo exato (hoje sobre a pintura; ADR-11).
- [ ] Estilo de viewport PS1 completo (snapping de vértice e UV afim); hoje só texturas 64 px RGB555 e sombreamento facetado.

## P1

- [x] `ground.car` estilos de carroceria: sedã, perua, SUV, picape (`car.bodyStyle`); esportivo segue como preset de hatch/sedã.
- [ ] `ground.motorcycle`, `ground.bicycle` (motor de sweep para quadro tubular; `wheel-set` v2 com aro raiado e roda central).
- [ ] `water.boat` (módulo `hull`).
- [x] Módulo `seating` (v1, carro) e interior visível (substitui o fundo escuro dos vidros). Layouts de moto, ônibus e barco: pendentes.

## P2

- [ ] `ground.truck`, `ground.bus`, `ground.animal-cart` (`wheel-set` v2: eixos N, rodado duplo, roda de madeira).
- [ ] `water.speedboat`, `water.sailboat` (`rigging`), `air.plane` (`wing-set`, `propulsion`), `air.helicopter` (`rotor-set`).

## P3

- [ ] `ground.hovercraft`, `water.ship`, `space.starship`.
- [ ] Estilos planejados: cartoon-cozy, retro-futurist.

## Limitações conhecidas

- Esterço gira em torno do centro do cubo (sem caster/KPI).
- Janelas laterais fixas (quarter) ficam sobre a pintura, sem furo; vidros de porta e para-brisa já são recortados.
- Luzes animam por escala do emissor (ADR-09); não há animação de cor ou intensidade.
- O bake de pintura em 512 px leva ~330 ms por material (ADR-02 pede revisão acima de 150 ms por asset); o cache evita repetir.
- Pose é estado de sessão: não é salva na receita nem no JSON.
- Miniaturas são representativas, não exatas (ADR-07); cache sem limite.
- Bundle ~713 kB (Three.js); sem code-splitting.
