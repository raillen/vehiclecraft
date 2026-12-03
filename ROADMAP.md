# Roadmap | VehicleCraft

Estado: **F0 + P0 (`ground.car` hatch) entregues em 03/12/2026**, aguardando revisão do mantenedor. Catálogo e prioridades: [docs/vehicles](docs/vehicles/README.md). Só marque caixas com evidência (teste, build, captura).

## F0 — Fundação

- [x] Contratos: receita, resultado, pivôs nomeados, sockets, eixos, diagnósticos (`src/model/assets/contract.ts`).
- [x] Schema em 3 camadas com composição explícita e overrides que só estreitam (ADR-01) — `tests/schema-and-validation.test.ts`.
- [x] PRNG e sub-seeds isoladas por dono — `tests/determinism.test.ts`.
- [x] Motores: loft de estações, torno, painel/contorno, assembly com conversão de pivô/eixo/escala.
- [x] Materiais na CPU portados do GLSL Studies + bake PNG no GLB (ADR-02) — `tests/export-and-materials.test.ts`.
- [x] Registro de 24 comandos com teste de sucesso e erro — `tests/commands.test.ts`.
- [x] Gates de arquitetura: camadas, ciclos, famílias isoladas, módulos sem família, geradores headless — `tests/architecture.test.ts`.
- [x] UI no padrão visual do PropCraft (comparada com a demo): pílulas flutuantes, painel "Personalização" com abas, temas claro/escuro, **cards de parte** com miniatura offscreen + cache + ícone SVG, teclado; fallback sem WebGL.
- [ ] UI: salvar presets do usuário, exportar OBJ e Viewer HTML (existem no PropCraft, fora do slice).
- [x] Exportação GLB 2.0 + receita JSON com round-trip.
- [ ] Bridge MCP stdio fino sobre o registro (como no PropCraft).
- [ ] Workflow de CI + GitHub Pages (`base: './'` já configurado).
- [ ] Script versionado de verificação WebGL (Playwright + SwiftShader) e regressão visual.
- [ ] Migração de receitas entre `generatorVersion`.
- [ ] Compressão do PNG/GLB (atalho registrado em `src/core/encoding/png.ts`).

## P0 — `ground.car` hatch

- [x] 51 parâmetros (20 próprios + 31 herdados), 7 presets, LOD0–2 dentro do orçamento (20k/10k/5k).
- [x] Uso real de `wheel-set`, `lights`, `glazing`, `powertrain`.
- [x] 4 pivôs de giro + 2 de esterço; sockets com ocupação.
- [x] Verificação visual WebGL via Chrome headless + SwiftShader (o navegador embutido do ambiente não tem WebGL).
- [ ] Revisão estética e de proporções pelo mantenedor.
- [ ] Estilo de viewport PS1 completo (snapping de vértice e UV afim); hoje só texturas 64 px RGB555 e sombreamento facetado.

## P1

- [ ] `ground.car` estilos de carroceria: sedã, SUV, esportivo, picape (`car.bodyStyle`).
- [ ] `ground.motorcycle`, `ground.bicycle` (motor de sweep para quadro tubular; `wheel-set` v2 com aro raiado e roda central).
- [ ] `water.boat` (módulo `hull`).
- [ ] Módulo `seating` e interior visível (substitui o fundo escuro dos vidros).

## P2

- [ ] `ground.truck`, `ground.bus`, `ground.animal-cart` (`wheel-set` v2: eixos N, rodado duplo, roda de madeira).
- [ ] `water.speedboat`, `water.sailboat` (`rigging`), `air.plane` (`wing-set`, `propulsion`), `air.helicopter` (`rotor-set`).

## P3

- [ ] `ground.hovercraft`, `water.ship`, `space.starship`.
- [ ] Estilos planejados: cartoon-cozy, retro-futurist.

## Limitações conhecidas

- Portas não são peças móveis; sem pivô de porta/tampa.
- Esterço gira em torno do centro do cubo (sem caster/KPI).
- Vidros sobre a pintura (sem recorte) e sem interior.
- Miniaturas são representativas, não exatas (ADR-07); cache sem limite.
- Bundle ~713 kB (Three.js); sem code-splitting.
