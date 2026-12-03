# Changelog

Histórico factual. Formato: data, o que mudou, evidência.

## 0.1.1 — 03/12/2026

### Alterado

- **UI refeita para seguir a referência do PropCraft** (a versão 0.1.0 foi desenhada sem abrir a demo e divergia dela): tema claro por padrão com alternância escuro, 3D em tela cheia com pílulas flutuantes, painel único "Personalização" com 4 abas, seções colapsáveis, cards de modelo com miniatura 4:3, menu Arquivo, popover de estilo e fundo, barra de câmera, toast, modal "Sobre", atalhos (Ctrl+Z/Y, F, V), gaveta em telas estreitas.
- Viewport com ciclorama, névoa, grade, sombra de contato, zoom, ângulos de câmera e overlays (bounds, pivôs, sockets).
- Cards de parte no mesmo desenho dos cards de modelo; miniaturas também para os presets.

### Adicionado

- Comandos `session.setViewport`, `session.resetParameters` e `preset.preview` (24 comandos, todos com teste de sucesso e erro).

### Evidência

- Capturas WebGL (Chrome + SwiftShader) lado a lado com a demo do PropCraft nos temas claro e escuro; navegação por setas nos cards; banner de erro.
- `tests/commands.test.ts`: 53/53.

## 0.1.0 — 03/12/2026

### Adicionado

- Documentação: AGENTS, README, ROADMAP, ADR-01…08, fundação, catálogo de 14 famílias (P0–P3), 10 fichas de módulo (4 detalhadas, 6 propostas), ficha detalhada de `ground.car` + 13 esqueletos, materiais e registro de porte, reuso das referências.
- Skills: 12 copiadas do PolyCraft com apêndice do projeto; 4 novas (`vehicle-family-authoring`, `vehicle-module-authoring`, `procedural-material-porting`, `part-card-thumbnails`).
- Scaffold Vite 8 + TypeScript 7 + Three r187 + Tailwind 4.3 (versões fixadas, ADR-04).
- Core: PRNG/mesh-math/registro/diagnósticos/quantizador PS1 do PropCraft; ruído e texturas portados do GLSL Studies; encoder PNG headless.
- Schema em 3 camadas com `composeVehicleSchema`; tipo de parâmetro `part`.
- Motores: loft de estações, torno, painel/contorno, assembly com pivô/eixo/escala universais.
- Módulos `wheel-set`, `lights`, `glazing`, `powertrain`.
- Família `ground.car` (hatch) com 7 presets e LOD0–2.
- 21 comandos headless; UI com cards de parte, miniaturas offscreen e fallback sem WebGL.
- Exportação GLB 2.0 com texturas e metadados; receita JSON.

### Corrigido durante a implementação

- Estações do loft a menos de 2 cm fora da caixa de roda eram tratadas como dentro dela, dobrando a malha (pego por `GEOM_WINDING_MISMATCH` em receitas aleatórias).
- Regra `CAR_TIRES_TOO_WIDE` não disparava dentro dos limites do carro; mínimo de assoalho subiu para 0,90 m.

### Evidência

- `npm test`: 83 testes, 83 passando.
- `npm run build`: typecheck + bundle OK.
- Capturas WebGL (Chrome headless + SwiftShader) de 4 presets × 3 vistas + traseira, sem erros de console.
