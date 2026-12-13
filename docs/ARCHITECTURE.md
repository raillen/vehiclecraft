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
    inspection-areas.ts    áreas de inspeção diegéticas derivadas do contrato
    part-bounds.ts         caixas de peças compartilhadas entre foco e inspeção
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
  ui/                      shell, inspector, inspection-overlay, camera-focus, part-card-grid, part-icons, dom, random-seed (semente nova do "Aleatório")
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

Referência: demo do PropCraft (https://raillen.com/propcraft/) e `src/ui/` do repositório. Tokens e classes foram copiados de lá (`src/styles.css`, constantes `FLOAT_CARD`, `FLOAT_BUTTON`, `ICON_BUTTON` em `src/ui/dom.ts`).

| Região | Arquivo | Conteúdo |
| --- | --- | --- |
| Viewport em tela cheia | `rendering/viewport/viewport.ts` | ciclorama + névoa, grade, sombra de contato, 3 luzes; zoom, enquadrar, giro automático, wireframe, ângulos, overlays (bounds, pivôs, sockets) |
| Pílulas superiores | `ui/shell.ts` | marca + métricas (tris, peças, malha), Ocultar 3D, desfazer/refazer, estilo + fundo, tema claro/escuro |
| Barra inferior esquerda | `ui/shell.ts` | câmera e visualização |
| Dock inferior direita | `ui/shell.ts` | Aleatório (semente nova a cada clique, `ui/random-seed.ts`) e menu Arquivo (GLB, receita JSON, importar) |
| Painel "Personalização" | `ui/inspector.ts` | abas Modelos / Geometria / Estrutura / Aparência; seções colapsáveis com sortear e travar; linhas com travar e restaurar; banner de erros com "Como resolver"; inspeção técnica |
| Cards de parte | `ui/part-card-grid.ts` | mesmo desenho dos "Modelos prontos"; teclado e rótulos (ADR-07) |
| Pontos de inspeção | `ui/inspection-overlay.ts` | pontos diegéticos de 24 px sobre as peças (âncoras de `core/inspection-areas.ts`, projetadas por quadro pelo viewport), rótulo no hover/foco e menu Inspecionar/Abrir·Fechar; botão "Pontos de inspeção" na barra de câmera (`session.setViewport` → `showInspectionPoints`) |

Diferenças deliberadas em relação ao PropCraft: escolha de **parte** do veículo é grade de cards (o PropCraft usa dropdown); enums que não são parte usam rádio segmentado; abas agrupam as camadas de parâmetros do ADR-01 (Geometria = dimensões e carroceria, Estrutura = rodas, luzes, vidros, motorização e detalhes, Aparência = materiais, desgaste, universais e pivô). Ainda ausentes: "Salvar preset" do usuário, exportar OBJ e Viewer HTML.

Configurações de exibição (`session.setViewport`) ficam fora da receita e do histórico.

**Pontos de inspeção diegéticos.** `core/inspection-areas.ts` deriva as áreas só do contrato (`deriveInspectionAreas`, sem DOM/Three/famílias): uma por pivô que abre (`door-hinge`, `hood-hinge`, `trunk-hinge`, `hatch-hinge`, `tailgate-hinge`, `sunroof-slide`, com `openValue` = limite superior), uma por `wheel-spin` e áreas por tag (`headlamp`, `taillamp`, `mirror`, `grille`, `exhaust`, `fuel-port`, `charge-port`) para peças ainda não cobertas por um pivô — por isso o retrovisor, que viaja no pivô da porta, não ganha ponto próprio. A âncora fica na face externa da caixa da área (eixo dominante do deslocamento em relação ao centro do veículo, normalizado pela meia-extensão, mais 0,02 m), calculada na pose de repouso. Comandos: `asset.getInspectionAreas` lista as áreas; `session.inspect { areaId | null }` guarda `inspectedAreaId` no snapshot (área desconhecida → `INSPECTION_AREA_NOT_FOUND`; área que some com a troca de asset volta a `null`); Abrir/Fechar reutiliza `pose.set` com `openValue`/`0`. Ao inspecionar, o shell foca a área (`focusRegion` com centro, raio e normal), realça as peças (`setHighlightedParts`, emissive do acento por material clonado) e mostra o chip "Sair da inspeção (Esc)". O viewport projeta as âncoras por quadro somente quando a câmera (ou a raiz do carro) muda, escondendo ponto atrás da câmera, fora da tela, de costas para ela ou durante órbita rápida; em modo de pilotagem o overlay some.
