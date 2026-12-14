# Reuso dos repositórios de referência

Leitura feita em 03/12/2026 (clone raso de `main`). PropCraft, PolyCraft e RetroCraft são do mantenedor; nenhum tem arquivo `LICENSE` (o `package.json` do PropCraft declara MIT). O GLSL Studies é MIT com arquivo de licença e avisos de terceiros.

## PropCraft (referência principal)

| Item | Decisão | Por quê |
| --- | --- | --- |
| `core/random/prng.ts`, `core/geometry/mesh-math.ts`, `core/agent-api.ts`, `core/diagnostics.ts`, `core/color/ps1-quantize.ts` | **Reaproveitado** (cópia) | Contratos estáveis e testados; mudar quebraria a família de estúdios. `mesh-math` ganhou normais suaves, espelho em X e rotação Y + escala. |
| `model/assets/parameter-schema.ts` | **Adaptado** | Mesmos campos; + `owner`, tipo `part` com `description/icon/previewTags/previewView`; grupos de veículos. |
| `model/assets/contract.ts` | **Adaptado** | Mantém receita/resultado/diagnóstico; troca conectores/apoios por `NamedPivot`, `SocketRecord`, eixos e versões de módulo; presets de material de veículos. |
| `model/assets/seed.ts`, `validation.ts` | **Adaptado** | Mesmas mensagens didáticas; `part` validado como escolha; textos citam VehicleCraft. |
| `generators/shared/randomizer.ts` | **Adaptado** | + filtro por `owner` (randomizar uma camada). |
| `generators/shared/assembly.ts` | **Adaptado** | + pivôs, sockets e conversão única de pivô/eixo/escala. |
| `export/asset-glb.ts` | **Adaptado** como `export/glb.ts` | + texturas PNG assadas, nó por peça com translação = pivô, metadados `vehiclecraft`. |
| `generators/shared/loft.ts`, `revolution.ts`, `panel.ts` | **Reescritos** com a mesma ideia | Os originais servem a móveis (almofadas, aduelas, tampos); veículos pedem loft de estações espelhado com estações duplicadas, torno em X e contornos convexos orientados. |
| `generators/shared/sweep.ts`, `bevel.ts` | **Deixados de fora** por ora | Nenhuma peça do hatch precisa; entram com moto/bicicleta (quadro tubular). |
| `generators/shared/retro-futurist.ts` | **Fora** | Estilo retrofuturista planejado, não implementado no slice. |
| Exportadores OBJ/MTL e HTML autônomo | **Fora** | Não pedidos; GLB + JSON cobrem a entrega. |
| Presets salvos do usuário, `localStorage` | **Fora** | Não pedidos no slice. |
| UI (`studio-shell`, `parameter-inspector`, `catalog-panel`) | **Adaptado o layout**, código novo | Mesmo workspace (catálogo, viewport, inspetor, exportação); inspetor por camada; **cards** para partes; enums como rádio segmentado. |
| `tests/core-architecture.test.ts` | **Adaptado** | + famílias isoladas, módulos sem família, geradores headless, imports dinâmicos. |
| AGENTS/README/ROADMAP/CHANGELOG/CLEAN_CODE | **Adaptado** | Mesmos papéis; CLEAN_CODE com exceções registradas. |

## PolyCraft

| Item | Decisão | Por quê |
| --- | --- | --- |
| `.agents/skills/` (12 skills pedidas) | **Copiado** + seção "No VehicleCraft" | Mesmas regras genéricas; o apêndice liga cada skill aos arquivos e gates deste repo. |
| Bridge MCP (`scripts/mcp-bridge.ts` do PropCraft/PolyCraft) | **Fora por ora** | O registro já é headless e exposto em `window.__VEHICLECRAFT_AGENT__`; o adaptador stdio é passo do ROADMAP. |
| CI de Pages (`.github/workflows/pages.yml`) | **Fora por ora** | Sem remoto nesta sessão; pendência registrada. |
| Verificação WebGL com Playwright | **Ideia aproveitada** | Usado o Playwright já instalado na máquina para capturas; script não versionado ainda. |

## RetroCraft

| Item | Decisão | Por quê |
| --- | --- | --- |
| ADRs em `docs/decisoes/` (formato, status, regra de não apagar) | **Adaptado** | Status `aceita` exige evidência executada citada. |
| Classificação de evidência (V/P/H/E) | **Adaptado** como marcação "a verificar" nas fichas | Mais leve para fichas de família. |
| Provas numéricas em Python | **Fora** | As provas aqui são testes TypeScript executáveis. |

## GLSL Studies

| Item | Decisão | Por quê |
| --- | --- | --- |
| `wear/01`, `wear/12`, `metals/03` | **Algoritmos portados** para TS | Ver [porting-log](materials/porting-log.md) e ADR-02. |
| Demais coleções | **Referência futura** | São cenas completas; só algoritmos isolados são portáveis. |

## Física veicular (12/12/2026)

Sete repositórios externos avaliados para o [plano de física](PHYSICS_PLAN.md). **Nada portado ainda.** A decisão por item (reescrever, traduzir com aviso, ou só ideia) fica no [mapa por fase](research/referencias-fisica-externas.md#4-mapa-por-fase-do-plano). Código traduzido entra em [THIRD_PARTY_NOTICES](../THIRD_PARTY_NOTICES.md) no mesmo commit.
