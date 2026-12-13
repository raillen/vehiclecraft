# Fundação técnica dos veículos

[Catálogo](README.md) · [Módulos](modules/README.md) · [Template de ficha](families/TEMPLATE.md) · [ADRs](../decisoes/README.md)

Contratos que **toda** família e **todo** módulo cumprem. O código é a fonte da verdade; este documento diz onde está cada contrato e qual regra ele impõe. Leitura obrigatória junto com a ficha da família e as fichas dos módulos que ela usa.

## 1. Camadas de parâmetros (ADR-01)

| Camada | Onde | Namespace | Quem conhece quem |
| --- | --- | --- | --- |
| 1. Base universal | `src/model/modules/base.ts` + campos `seed`, `style`, `lod` da receita | `base.*` | todos leem; ninguém altera |
| 2. Módulo de capacidade | `src/model/modules/<id>.ts` (schema, sockets, derivados) + `src/generators/modules/<id>.ts` (geometria) | um por módulo (`wheels.*`, `lights.*`…) | não conhece famílias |
| 3. Família | `src/model/families/<categoria>/<família>.ts` + `src/generators/<categoria>/<família>/` | `<família>.*` (ex.: `car.*`) | conhece base e os módulos que compõe; nunca outra família |

A família compõe o schema **explicitamente**:

```ts
const COMPOSED = composeVehicleSchema(
  BASE_MODULE,
  [{ module: WHEEL_SET_MODULE, overrides: { 'wheels.rimDiameterInches': { min: 12, max: 20, defaultValue: 14 } } }, { module: LIGHTS_MODULE }],
  { id: 'ground.car', namespace: 'car', schema: CAR_SCHEMA },
);
```

Overrides só **estreitam** (`min`, `max`, `defaultValue`, `allowedChoices`). Qualquer outra coisa lança `SchemaCompositionError` ao carregar o módulo (o teste falha).

### Base universal (`base.*`)

| Chave | Tipo | Limites / opções | Default | Efeito |
| --- | --- | --- | --- | --- |
| `base.scaleMultiplier` | float | 0,25–4 × (passo 0,05) | 1 | 1 = metros reais. Aplicado no fim pelo assembly. |
| `base.palette` | enum | factory-classic, urban-pastel, utility, racing, midnight, custom | factory-classic | Cores primária/secundária/acabamento (`resolvePalette`). |
| `base.primaryColor` / `secondaryColor` / `trimColor` | color | hex #rrggbb | — | Visíveis só com `palette = custom`. |
| `base.paintFinish` | enum | gloss, metallic, matte | gloss | Material global da pintura (`createPaintMaterial`). |
| `base.wear` / `base.dirt` / `base.rust` | float | 0–1 (0,05) | 0,1 / 0,15 / 0 | Sobreposições de textura (ADR-02). |
| `base.pivotMode` | enum | ground-center, rear-axle, bounds-center | ground-center | Origem do asset (ADR-05). |
| `base.forwardAxis` | enum | +z, −z, +x, −x | +z | Para onde a frente aponta no arquivo. |

Campos da receita: `seed` (texto 1–128), `style` (só estilos implementados), `lod` (0, 1, 2).

## 2. `ParameterDefinition` (estende o PropCraft)

Arquivo: `src/model/assets/parameter-schema.ts`. Todo parâmetro tem:

| Campo | Regra |
| --- | --- |
| `key` | `<namespace>.<nomeCamelCase>`, namespace do dono. Unidades no nome quando ajudar (`lengthMeters`, `tireWidthMm`). Chaves novas: unidade por extenso (`jounceTravelMillimeters`); `Mm`/`Pct` existentes ficam como IDs legados ([CLEAN_CODE](../CLEAN_CODE.md#padrão-de-engenharia-global)). |
| `type` | `float`, `int`, `enum`, `bool`, `color` ou **`part`** (escolha de parte em cards). |
| `owner` | id do dono: `base`, id do módulo, ou id da família. |
| `label`, `description` | Português, didático; a descrição aparece no card/tooltip. |
| `unit` | Obrigatória para números com unidade física. |
| `min`, `max`, `step` | Numéricos. Limites vêm de referências reais da ficha. |
| `defaultValue` | Sempre válido sozinho e com os demais defaults. |
| `group` | `universal`, `dimensions`, `body`, `wheels`, `lights`, `glazing`, `powertrain`, `details`, `materials`, `wear`, `export`. Grupo `chassis` previsto na Fase 5 do [plano de física](../PHYSICS_PLAN.md). |
| `visibleWhen` | Função pura de `ParameterRecord` (ex.: só mostrar `wheels.spokeCount` para aros raiados). |
| `affects` | `geometry`, `material`, `both`, `metadata`. |
| `randomPolicy` | `fixed`, `uniform`, `triangular` (em torno do valor atual), `weighted` (pesos das choices). |
| `subSeedComponent` | `<owner>:<componente>`; chaves que devem variar juntas podem compartilhar o componente. |
| `choices` (`enum`/`part`) | `value`, `label`, `weight?`; em `part` também `description` e `icon` (`PartIconId`); `availableWhen?` e `unavailableHint?` desabilitam o card com explicação (ADR-11). |
| `availableWhen`, `unavailableHint` (`bool`) | Mesma ideia para um interruptor: só pode ficar ligado quando a regra vale (ex.: sem barra de luz com farol escamoteável). O interruptor aparece desabilitado com o motivo, `family.describe` devolve `available`, a validação dá `PARAM_TOGGLE_UNAVAILABLE` e a família só restringe (`ParameterOverride.toggleAvailability`, combinada com E à do módulo). |
| `randomOrder`, `randomRangeWhen`, `randomWeightsWhen` | Só por override da família: ordem do sorteio e faixas/pesos condicionados a valores já sorteados (ADR-10). |
| `previewTags`, `previewView` (`part`) | Tags das peças mostradas na miniatura e vista da câmera (`front`, `rear`, `side`, `three-quarter`, `wheel`). |

**Regra de UI**: toda escolha de **parte** do veículo é `type: 'part'`. Nunca use `enum` para uma parte. Use `enum` apenas para opções que não são peças (paleta, acabamento, pivô).

## 3. Sub-seeds e determinismo

- PRNG: FNV-1a + Mulberry32 (`src/core/random/prng.ts`, cópia do PropCraft).
- Randomização: cada chave usa `createComponentRng(seed, família, versão, "<subSeedComponent>:<key>")`. Travar ou mudar uma chave nunca altera o sorteio de outra.
- Geometria e texturas de um módulo: `deriveComponentSeed(context, <id do módulo>, <versão do módulo>, "<componente>")` (`src/generators/shared/build-context.ts`). Não depende de parâmetros de nenhuma outra camada.
- Proibido: `Math.random`, `Date.now`, `performance.now`, DOM, Three.js e hash com `sin()` em `model`, `core`, `generators`, `export` (gate em `tests/architecture.test.ts`).
- A semente só muda texturas, a menos que o usuário randomize parâmetros.

## 4. Sockets (família → módulo)

A família **oferece** sockets tipados; o módulo **consome** e devolve os ids ocupados. O módulo nunca calcula onde fica algo na carroceria.

| Tipo | Interface (arquivo) | Campos essenciais |
| --- | --- | --- |
| Eixo | `AxleSocket` (`model/modules/wheel-set.ts`) | `id`, `positionZ`, `halfTrack` (0 = roda central; plano do cubo, o módulo soma o deslocamento do ET), `steerable`, `maxSteerDegrees`, `tireSet` (`rear` = pneu traseiro mais largo) |
| Lâmpada | `LampSocket` (`model/modules/lights.ts`) | `id`, `role` (headlamp/taillamp/fog/**light-bar**), `side` (a barra de luz dianteira é `center`, no plano de simetria; `maxWidth` = faixa entre as bordas externas dos faróis, que o módulo apara até o vão entre os faróis que monta), `position`, `normal` (para fora), `up`, `maxWidth`, `maxHeight`, `flush?`/`surface?`/`retract?` (encaixe, ADR-12) |
| Abertura de vidro | `ApertureSocket` (`model/modules/glazing.ts`) | `id`, `role`, 4 `corners` coplanares em volta do perímetro, `normal` para fora |
| Escapamento | `ExhaustSocket` (`model/modules/powertrain.ts`) | `id`, `slot` (left/center/right), `position`, `direction` do fluxo |
| Tomada de recarga | `ChargePortSocket` (idem) | `id`, `position`, `normal`, `up` |

A família transforma cada oferta em `SocketRecord` (`provider`, `consumer`, `position`, `normal`, `occupied`) para inspeção (`asset.getSockets`) e exportação. Socket oferecido e não ocupado é normal (ex.: farol de neblina desligado).

## 5. Pivôs nomeados (ADR-05)

`NamedPivot` em `src/model/assets/contract.ts` (ADR-05, ADR-09): `kind`, `role`, `origin`, `axis`, `limits`, `partIds` e `parentPivotId` (esterço → giro). Peças presas ao pivô por `attachGroup`; o GLB nomeia a hierarquia raiz → pivô → peça. Canais de luz (`LightChannel`) e clipes padrão (`buildStandardAnimations`) saem de pivôs e emissores. Papéis: `wheel-spin`, `wheel-steer`, `door-hinge`, `hood-hinge`, `headlamp-hinge` (faróis escamoteáveis), `trunk-hinge`, `hatch-hinge`, `tailgate-hinge`, `sunroof-slide`; previstos: `propeller-spin`, `rotor-spin`, `rudder`, `aileron`, `landing-gear`, `handlebar-steer`. Limites em graus (rotação) ou metros (translação); ±360 significa sem batente. Só declare pivô de peça que existe como nó próprio. Peças de um pivô têm origem no pivô, exceto emissores de canal de luz (origem no próprio centro, nó filho deslocado).

Um clipe também pode mover o veículo inteiro (`AnimationTarget` `root`: translação em metros e rumo em graus; no GLB, translação e rotação do nó raiz). O clipe `drive` (manobra com zigue-zague, drift e retorno) sai de graça para quem tem rodas em dois eixos ([ADR-17](../decisoes/adr-17-movimento-raiz.md)).

## 6. Peças, materiais e assembly

- Uma peça (`AddPartInput`): `partId` estável (`<dono>.<parte>[.<lado>]`), `label`, `ownerModule`, `tags`, `materialSlot`, `material`, `mesh` (no frame local) e `position` (origem do nó).
- Agrupe malhas do mesmo material em uma peça (`mergeMeshes`) para limitar draw calls; separe quando a peça precisa de pivô próprio.
- Materiais: `createMaterial(context, { preset, textureSeed, color?, variant?, opacity?, emissive…, agingScale? })` e `createPaintMaterial(context, cor, seed)`. Presets em `MATERIAL_PRESETS` (`contract.ts`).
- Coordenadas internas: metros, +Y cima, +Z frente, +X esquerda; chão em y = 0; centro do entre-eixos em z = 0. O assembly (`finalize`) aplica pivô, eixo e escala uma única vez.
- Motores disponíveis em `src/generators/shared/`: `loft.ts` (estações espelhadas), `lathe.ts` (revolução em X), `panel.ts` (contorno convexo extrudado, caixas, contornos prontos), `assembly.ts`, `randomizer.ts`. Reutilize antes de criar.

### Encaixe (ADR-12)

- Acessório **embutido** declara a abertura (contorno 2D + referencial) e a família corta suas cascas fixas com `cutMeshWithPrism` (`generators/shared/mesh-cut.ts`); nunca uma laje plana sobre superfície curva.
- O corte limpa também o que fica dentro da abertura (capô, face interna, vedações, cofre).
- Acessório **retrátil** (farol escamoteável) recebe um bolsão no soquete (`LampSocket.retract`) e gira num pivô próprio.
- Acessório que precisa seguir a lataria consulta a **sonda** `createHeightField` (`generators/shared/surface-probe.ts`); o soquete leva a função em `surface` (ex.: `LampSocket.surface`).
- Peças internas usam a pele real (`skinHalfWidthAt`, `minSkinHalfWidth`, `skinTopAt` da família), não `largura − constante`.
- `tests/fitment.test.ts` é o detector: contenção, sobreposição na vista frontal, saliência e costuras abertas.

## 7. Bounds, métricas e diagnósticos

- `AssetMetadata`: `dimensions`, `bounds`, `pivotMode`, `axes`, `pivots`, `sockets`, `groundContacts`, `collisionBounds`, `materialSlots`, `modules` (id + versão), `lod`, `triangleBudget`, `styleTags` e campo opcional `physics?: VehiclePhysicsSummary` (`version: 1`, em escala 1 e sem motorista, ausente em famílias sem física; [plano de física §1.2](../PHYSICS_PLAN.md#12-saída-derivada-metadataphysics-campo-opcional-novo)). O contrato (`model/assets/contract.ts`) não importa física nem famílias; o gerador entrega o resumo ao `assembly.ts` nas opções de `finalize`. Ainda não vai para os `extras` do GLB até a Fase 5.
- `inspectPartsGeometry` (core) gera erro para malha vazia, NaN, índice fora, triângulo degenerado e **winding** incoerente. Nenhum preset, LOD ou receita aleatória válida pode ter erro.
- Diagnóstico ao usuário: `code`, `severity`, `path` (`parameters.<key>`), `message` (o que aconteceu e por quê) e `hint` (como corrigir), `relatedPaths` com **todas** as chaves envolvidas. Português didático.
- Orçamento: a família declara `triangleBudget` por LOD; excedê-lo gera aviso `BUDGET_TRIANGLES_EXCEEDED` e os testes exigem ficar abaixo.

## 8. LOD

LOD0 = detalhe completo; LOD1 ≈ metade dos segmentos; LOD2 ≈ um quarto e sem miúdos (porcas). `resolveSegments(context, segmentosLOD0, mínimo)` aplica LOD e estilo. Cada LOD deve ter menos triângulos que o anterior (testado).

## 9. Exportação (ADR-02, ADR-05)

- **GLB 2.0** (`src/export/glb.ts`): nó raiz com `extras.vehiclecraft` = receita, eixos, pivô, dimensões, pivôs, canais de luz, clipes, sockets, contatos e versões de módulo; **hierarquia** raiz → nós de pivô → nós de peça; **animações** (rotação/translação dos pivôs, escala dos emissores); PBR com 3 PNGs assados (cor, normal, metallicRoughness) e extensões `KHR_materials_clearcoat`, `KHR_materials_iridescence` e `KHR_materials_emissive_strength`; `alphaMode: BLEND` quando opaco < 1; amostrador `NEAREST` no estilo retro-ps1.
- **Receita JSON** (`src/export/serialize.ts`): reimportável (`recipe.import`, limite 1 MiB).
- Round-trip obrigatório: regenerar a partir da receita embutida produz geometria idêntica (hash).

## 10. Comandos (UI é cliente)

Todo controle e toda escolha existem como comando em `src/agent/commands.ts`: `catalog.list`, `family.describe`, `recipe.create|validate|patch|randomize|import`, `part.listChoices|select|preview|previewKey`, `preset.list|apply|preview`, `asset.inspect|getInspectionAreas|getParts|getPivots|getSockets|export`, `pose.get|set|reset`, `session.getState|inspect|setViewport|resetParameters|undo|redo`. A pose (aberturas, luzes, giro, clipe em reprodução e loop) e a área inspecionada (`session.inspect`) são estado de sessão: não entram na receita nem no histórico (ADR-09). Cada comando tem teste de sucesso e de erro (`tests/commands.test.ts` falha se faltar).

## 11. Como adicionar uma família (resumo; detalhe na skill `vehicle-family-authoring`)

1. Ficha em `docs/vehicles/families/<id>.md` a partir do [template](families/TEMPLATE.md).
2. `src/model/families/<cat>/<família>.ts`: schema `<ns>.*`, `composeVehicleSchema`, defaults, `create…Recipe`, layout puro, `validate…Semantics`.
3. `src/generators/<cat>/<família>/`: corpo, ofertas de sockets, chamadas aos módulos, `finalize` com âncoras de pivô e orçamento por LOD.
4. Registrar em `src/generators/registry.ts` e marcar `implemented: true` em `src/model/catalog.ts`.
5. Presets em `src/model/presets.ts` (≥ 5).
6. Testes: copiar `tests/car.test.ts` como modelo (presets × LOD, módulos usados, dimensões, pivôs, sockets, convenções, receitas aleatórias).

## 12. Versões

`generatorVersion` da família sobe quando ela ou um módulo composto muda a saída para a mesma receita. `version` de cada módulo sobe quando a geometria/material dele muda. Receitas com versão diferente são rejeitadas com `RECIPE_GENERATOR_VERSION_MISMATCH` (migração: pendente, ver ROADMAP).
