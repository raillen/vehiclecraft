# Arquitetura

[Docs](README.md) · [Clean code](CLEAN_CODE.md) · [ADRs](decisoes/README.md)

Mesma separação do PropCraft (`model/core/generators/rendering/ui/export/agent`), mais a divisão **módulos × famílias** do ADR-01.

```text
src/
  main.ts                  composition root (agent + shell)
  app-version.ts
  model/
    assets/                contract, parameter-schema, composition, seed, validation
    modules/               camada 1 (base) e 2 (schemas de módulos, sockets, derivados)
    families/<cat>/        camada 3 (schema da família, composição explícita, layout, semântica)
    catalog.ts, presets.ts
  core/
    agent-api.ts           registro de comandos injetável (sem handlers)
    diagnostics.ts         inspeção geométrica
    geometry/              mesh-math (builder, normais, espelho, rotações)
    random/                PRNG FNV-1a + Mulberry32
    materials/             ruído e receitas de textura (CPU, ADR-02)
    color/                 quantização PS1
    encoding/              PNG headless
  generators/
    shared/                loft, lathe, panel, assembly, build-context, randomizer
    modules/               geometria dos módulos (não conhecem famílias)
    <cat>/<família>/       corpo, detalhes e generate da família
    registry.ts            único ponto que liga descritor de modelo e gerador
  export/                  glb (com texturas), serialize
  agent/commands.ts        handlers dos comandos (sessão transacional, undo/redo)
  rendering/               material-factory, mesh-adapter, viewport, thumbnails
  ui/                      shell, top-bar, studio-search, compass, inspector, part-card-grid, part-icons, dom, camera-focus, random-seed (semente nova do "Aleatório")
tests/                     *.test.ts (node --test via tsx)
```

## Fronteiras (testadas em `tests/architecture.test.ts`)

| Camada | Pode importar | Proibido |
| --- | --- | --- |
| model | model | todo o resto |
| core | core, model | Three.js, DOM, geradores |
| generators | generators, core, model | rendering, ui, export, DOM, GPU |
| export | export, core, model | ui, rendering, sessão |
| agent | agent, export, generators, core, model | ui, DOM |
| rendering | rendering, core, model | ui, agent, generators |
| ui | ui, rendering, agent, core, model | geradores e exportadores diretos (usa comandos) |
| main | todas | lógica de domínio |

Regras extras: (1) arquivo de uma família não importa outra família; (2) `model/modules` e `generators/modules` não importam famílias nem citam IDs de família; (3) `model`, `core`, `generators` e `export` são headless (sem `three`, DOM, `Math.random`, relógio); (4) sem ciclos.

## Fluxo

```mermaid
flowchart TD
  UI[UI: cards, sliders] --> CMD[Registro de comandos]
  BR[Bridge futuro MCP/HTTP] --> CMD
  CMD --> VAL[validateRecipeEnvelope + semântica da família]
  VAL --> GEN[Gerador da família]
  GEN --> SOCK[Sockets tipados] --> MOD[Módulos: wheel-set, lights, glazing, powertrain]
  GEN --> ASM[Assembly: pivô, eixo, escala, diagnósticos]
  MOD --> ASM
  ASM --> RES[AssetResult]
  RES --> VIEW[Viewport + miniaturas]
  RES --> EXP[GLB / JSON]
```

Comandos que mudam a receita são transacionais: validam, geram, inspecionam e só então trocam o asset; um erro nunca substitui o último asset válido. Sem WebGL, a UI segue funcionando (cards com ícones SVG, viewport com aviso) e a exportação continua headless.

## Interface

Base visual derivada dos tokens do PropCraft (`src/styles.css`, constantes `FLOAT_CARD`, `FLOAT_BUTTON`, `ICON_BUTTON` em `src/ui/dom.ts`), evoluída para o layout dedicado do VehicleCraft Studio:

| Região | Arquivo | Conteúdo |
| --- | --- | --- |
| Barra superior fixa (`h-12`) | `ui/top-bar.ts` | marca + versão, métricas inline (tris, peças, malha), busca ao vivo (`Ctrl+K` / `/`), `Restaurar`, ajuda (`?`), alternador de tema (`☀️/🌙`) e CTA `Exportar 3D` (GLB) |
| Busca pura determinística | `ui/studio-search.ts` | normalização NFD e busca ranqueada em presets e parâmetros visíveis da família |
| Viewport em tela cheia | `rendering/viewport/viewport.ts` | ciclorama + névoa, grade, sombra de contato, 3 luzes; projeção `Perspectiva / Orto`, ferramenta `Orbit / Pan`, azimute para bússola, captura PNG (`renderer.render + toBlob`), overlays (`bounds`, `pivôs`, `sockets`) |
| Bússola `N / E / S / W` | `ui/compass.ts` | mostrador SVG sincronizado ao azimute da câmera com botões cardeais acessíveis |
| Pílula superior do viewport | `ui/shell.ts` | desfazer/refazer, `Ocultar UI` (`U`/`Esc` para restaurar), `Estilo ▾`, `Estúdio ▾` (fundos) e `Perspectiva / Orto` |
| Barra inferior esquerda | `ui/shell.ts` | grupos com divisores: navegação (`Pan`/`Orbit`), zoom/enquadrar (`−`/`+`/`F`), captura/movimento (`PNG`, `Animações`, `Rotação automática`) e visualização (`Grade`, `Wireframe`, `Ângulos e overlays`) |
| Dock inferior direito | `ui/shell.ts` | `Dirigir`, `Aleatório` (semente nova a cada clique, `ui/random-seed.ts`), `Arquivo ▾` (GLB, JSON, importar) e `Personalizar` no mobile |
| Painel "Personalização" | `ui/inspector.ts` | cabeçalho fixo, 5 abas (`Modelos`, `Carroceria`, `Equipamentos`, `Pintura`, `Animação`), busca ao vivo + chips de filtro em `Modelos`, seções colapsáveis com sortear/travar, foco por parâmetro e inspeção técnica |
| Cards de parte | `ui/part-card-grid.ts` | grade de cards com miniatura offscreen, teclado e rótulos (ADR-07) |

Diferenças deliberadas em relação ao PropCraft: barra superior dedicada com busca e `Exportar 3D`, bússola e alternância `Perspectiva / Orto` + `Pan / Orbit` + captura PNG + `Ocultar UI`, escolha de **parte** em grade de cards (o PropCraft usa dropdown), enums em rádio segmentado e 5 abas agrupando as camadas do ADR-01 + pose/animações. Ainda ausentes: "Salvar preset" do usuário, exportar OBJ e Viewer HTML.

Configurações de exibição (`session.setViewport`) ficam fora da receita e do histórico.
