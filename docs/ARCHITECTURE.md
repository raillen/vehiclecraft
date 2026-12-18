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
    physics/               derivação pura de massa, CG, distribuição de peso, inércia de guinada, suspensão, pneu, motor, marchas, dinamômetro, aero e massa girante (sem família)
    powertrain/            arranjos de motor (tabela de ignições) e perfil sonoro derivado da receita (sem família, ADR-22)
    catalog.ts, presets.ts
  core/
    agent-api.ts           registro de comandos injetável (sem handlers)
    diagnostics.ts         inspeção geométrica
    inspection-areas.ts    áreas de inspeção diegéticas derivadas do contrato
    part-bounds.ts         caixas de peças compartilhadas entre foco e inspeção
    geometry/              mesh-math (builder, normais, espelho, rotações)
    random/                PRNG FNV-1a + Mulberry32
    materials/             ruído e receitas de textura (CPU, ADR-02)
    audio/                 núcleo DSP do som do motor: filtros, pulsos por cilindro, sintetizadores, controlador (puro, sem DOM/Web Audio, testado em Node; ADR-22)
    color/                 quantização PS1
    encoding/              PNG headless
  generators/
    shared/                loft, lathe, panel, assembly, build-context, randomizer
    modules/               geometria dos módulos (não conhecem famílias)
    <cat>/<família>/       corpo, detalhes e generate da família
    registry.ts            único ponto que liga descritor de modelo e gerador
  export/                  glb (com texturas), serialize
  agent/commands.ts        handlers dos comandos (sessão transacional, undo/redo)
  rendering/               material-factory, mesh-adapter, viewport, thumbnails, play/ (track-scene, street-buildings, dyno-scene), audio/ (player + AudioWorklet do som do motor)
  ui/                      shell, top-bar, studio-search, compass, inspector, inspection-overlay, camera-focus, part-card-grid, part-icons, tech-sheet, dyno-room, dyno-chart, drive-hud, engine-sound-controls, dom, random-seed (semente nova do "Aleatório")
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
| Viewport em tela cheia | `rendering/viewport/viewport.ts` | ciclorama + névoa, grade, sombra de contato, 3 luzes; projeção `Perspectiva / Orto`, ferramenta `Orbit / Pan`, azimute para bússola, captura PNG (`renderer.render + toBlob`), projeção por quadro e realce emissivo de inspeção, overlays (`bounds`, `pivôs`, `sockets`) |
| Bússola `N / E / S / W` | `ui/compass.ts` | mostrador SVG sincronizado ao azimute da câmera com botões cardeais acessíveis |
| Pílula superior do viewport | `ui/shell.ts` | desfazer/refazer, `Ocultar UI` (`U`/`Esc` para restaurar), `Estilo ▾`, `Estúdio ▾` (fundos) e `Perspectiva / Orto` |
| Barra inferior esquerda | `ui/shell.ts` | grupos com divisores: navegação (`Pan`/`Orbit`), zoom/enquadrar (`−`/`+`/`F`), captura/movimento (`PNG`, `Animações`, `Rotação automática`) e visualização (`Grade`, `Wireframe`, `Pontos de inspeção`, `Ângulos e overlays`) |
| Dock inferior direito | `ui/shell.ts` | `Dinamômetro`, `Aleatório` (semente nova a cada clique, `ui/random-seed.ts`), `Arquivo ▾` (GLB, JSON, importar) e `Personalizar` no mobile; `Dirigir` (mutuamente exclusivo com o dinamômetro) só entra no dock com `DRIVE_MODE_ENABLED` (`model/settings.ts`), hoje `false` |
| Painel "Personalização" | `ui/inspector.ts` | cabeçalho fixo, 6 abas (`Modelos`, `Carroceria`, `Equipamentos`, `Chassi`, `Pintura`, `Animação`), busca ao vivo + chips de filtro em `Modelos`, seções colapsáveis com sortear/travar, faixas recomendadas em `Chassi`, foco por parâmetro e inspeção técnica |
| Ficha técnica | `ui/tech-sheet.ts` | modal comparativo (Atual × preset via `physics.describe`), selos de procedência (`calculado`/`dossiê`/`provisória ⚠️`) e leitura de Cd/CdA |
| Sala do dinamômetro | `ui/dyno-room.ts`, `ui/dyno-chart.ts`, `rendering/play/dyno-scene.ts` | bancada 3D com rolos nos eixos motrizes, playback determinístico (~8 s) sobre `physics.dyno`, gráfico SVG dual (`Nm` × `kW`) sondável por teclado e curva-fantasma de sessão |
| Jogo Dirigir (ADR-25) | `ui/shell.ts`, `ui/drive-hud.ts`, `ui/drive-pause-menu.ts` | **Desligado no estúdio** (`DRIVE_MODE_ENABLED = false`): sem botão no dock nem `Ir para o modo Dirigir` na sala do dinamômetro; `session.setViewport { playMode: true }` segue aceito pela API de comandos. tela cheia: com `playMode` toda a interface do estúdio some (como na sala do dinamômetro). HUD sobre tokens `--game-*`: conta-giros circular com luzes de troca, marcha, km/h e pílulas TCS/ABS/ESC (embaixo à direita); quatro pneus com aderência usada, linha "Deriva \| Tração" e radar G (embaixo à esquerda); minimapa do circuito (em cima à direita). `Esc` alterna `drive.pause`, que congela a física; o menu de pausa (`Continuar`, som do motor, "Câmera gira com o carro", controles, `Sair para o estúdio` → `drive.exit`) é o único caminho de volta. Atalhos do estúdio ficam desligados no jogo |
| Som do motor | `ui/engine-sound-controls.ts`, `rendering/audio/` (player + worklet), `rendering/viewport/viewport.ts` | switch + slider de volume (`session.setViewport` → `engineSoundEnabled`/`engineSoundVolume`) no menu de pausa do Dirigir e no cabeçalho do dinamômetro; o viewport alimenta giro/acelerador/marcha do núcleo DSP de `core/audio` (ADR-22), que roda no worklet e é testado offline em Node com o mesmo sinal |
| Cards de parte | `ui/part-card-grid.ts` | grade de cards com miniatura offscreen, teclado e rótulos (ADR-07) |
| Pontos de inspeção | `ui/inspection-overlay.ts` | pontos diegéticos de 24 px sobre as peças (âncoras de `core/inspection-areas.ts`, projetadas por quadro pelo viewport), rótulo no hover/foco e menu Inspecionar/Abrir·Fechar; toggle `Pontos` na barra inferior (`P`), switch "Pontos de inspeção" no menu *Overlays de inspeção* (`session.setViewport` → `showInspectionPoints`) |

Diferenças deliberadas em relação ao PropCraft: barra superior dedicada com busca e `Exportar 3D`, bússola e alternância `Perspectiva / Orto` + `Pan / Orbit` + captura PNG + `Ocultar UI`, escolha de **parte** em grade de cards (o PropCraft usa dropdown), enums em rádio segmentado, 6 abas agrupando as camadas do ADR-01 + física derivada + pose/animações, sala de dinamômetro e modo Dirigir. Ainda ausentes: "Salvar preset" do usuário, exportar OBJ e Viewer HTML.

**Telas estreitas.** A barra inferior esquerda e o dock ficam lado a lado só quando o viewport tem pelo menos 1000 px (`@[1000px]`); abaixo disso ficam empilhados e centralizados, a barra acima do dock. Abaixo de 560 px de viewport, o dock e o `−`/`+` de zoom mostram só ícones (exceto `Personalizar`); o zoom some porque a pinça já faz isso. Abaixo de `sm` (640 px), a pílula superior fica em uma linha só de ícones e a marca da barra superior mostra só o logotipo. Os menus `Estilo`, `Animações` e `Arquivo` se ancoram na barra inteira em vez do botão nessas larguras, para não sair da tela. Botões que viram só ícone têm `aria-label`.

Configurações de exibição (`session.setViewport`) ficam fora da receita e do histórico.

**Pontos de inspeção diegéticos.** `core/inspection-areas.ts` deriva as áreas só do contrato (`deriveInspectionAreas`, sem DOM/Three/famílias): uma por pivô que abre (`door-hinge`, `hood-hinge`, `trunk-hinge`, `hatch-hinge`, `tailgate-hinge`, `sunroof-slide`, com `openValue` = limite superior), uma por `wheel-spin` e áreas por tag (`headlamp`, `taillamp`, `mirror`, `grille`, `exhaust`, `fuel-port`, `charge-port`) para peças ainda não cobertas por um pivô — por isso o retrovisor, que viaja no pivô da porta, não ganha ponto próprio. A âncora fica na face externa da caixa da área (eixo dominante do deslocamento em relação ao centro do veículo, normalizado pela meia-extensão, mais 0,02 m), calculada na pose de repouso. Comandos: `asset.getInspectionAreas` lista as áreas; `session.inspect { areaId | null }` guarda `inspectedAreaId` no snapshot (área desconhecida → `INSPECTION_AREA_NOT_FOUND`; área que some com a troca de asset volta a `null`); Abrir/Fechar reutiliza `pose.set` com `openValue`/`0`. Ao inspecionar, o shell foca a área (`focusRegion` com centro, raio e normal), realça as peças (`setHighlightedParts`, emissive do acento por material clonado) e mostra o chip "Sair da inspeção (Esc)". O viewport projeta as âncoras por quadro somente quando a câmera (ou a raiz do carro) muda, escondendo ponto atrás da câmera, fora da tela, de costas para ela ou durante órbita rápida; em modo de pilotagem o overlay some.
