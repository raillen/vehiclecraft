# Plano de implementação — modelagem, modularidade e materiais do `ground.car`

[Docs](README.md) · [ROADMAP](../ROADMAP.md) · [Dossiê de pesquisa](research/dossie-pesquisa.md) · [Ficha do carro](vehicles/families/ground.car.md)

Estado (05/12/2026): **em execução** — Fase 2 (corpo) e Fase 4 (materiais) parcialmente entregues na v0.4 por prioridade do mantenedor ("a modelagem não está boa em nenhum estilo"); a migração (0.3) e o script de captura entraram antes da Fase 1, que foi **entregue em 07/12/2026** (saída idêntica; ver §5). Detalhe no [CHANGELOG](../CHANGELOG.md) e no [ROADMAP](../ROADMAP.md). Baseline medido em 05/12/2026: `npm test` 115/115 verde; código com 72 parâmetros (12 base + 33 `car.*` + 27 de módulos) e 19 presets.

## 1. Fontes e precedência

1. [AGENTS.md](../AGENTS.md) e os [ADRs](decisoes/README.md) **vencem** em qualquer conflito.
2. O [dossiê](research/dossie-pesquisa.md) (cópia versionada do markdown embutido em `VehicleCraft Dossier.html`) fornece números, faixas e o roteiro P0–P2. Entre duas fases do dossiê, vale a mais recente (ex.: hatch WB/L 0,61–0,65 de §14.6/Apêndice C, não 0,58–0,67 do Apêndice A).
3. Tudo que o dossiê marca ⚠️ ("faixa de projeto") **não é fato**: entra como default de projeto, com comentário `shortcut:`/hipótese, e é calibrado depois por blueprint.
4. Da §18 do dossiê (UI "CraftSuite"), o shell adota o layout aprovado do VehicleCraft Studio sobre os tokens do PropCraft: barra superior fixa com busca (`Ctrl+K`/`/`), métricas e `Exportar 3D`, pílula superior central com `Ocultar UI`, `Estúdio` e `Perspectiva / Orto`, bússola `N/E/S/W`, captura PNG, alternância `Pan / Orbit` e painel "Personalização" com 5 abas ([arquitetura](ARCHITECTURE.md#interface)).

## 2. Princípios de execução

- **Não reescrever.** O loft + layout puro + validação + sub-seeds resolvem o difícil (determinismo, painéis móveis, furos de vidro). Subimos a *resolução da gramática* dentro do motor atual.
- **Rede de segurança antes de mexer em geometria** (Fase 0): hashes de referência por preset × LOD.
- **Refatorar e mudar comportamento nunca no mesmo passo.** Fase 1 prova saída idêntica; geometria só muda na Fase 2.
- **Parâmetro novo tem default que reproduz o comportamento atual** (delta = 0, constante atual), `subSeedComponent` e `randomOrder` próprios — senão o sorteio existente muda e quebra o determinismo (risco 3 do dossiê).
- **Versionamento (Fundação §12):** módulo muda geometria/material → sobe `version` do módulo; qualquer mudança de saída para a mesma receita → sobe `generatorVersion` do carro. Uma única subida (2 → 3) por lote, ao fim da Fase 2/3.
- Overrides só estreitam (ADR-01): limite maior que o do módulo = módulo novo, não override.
- Cada item fecha com: teste de sucesso e de erro, `npm test` + `npm run build`, ficha/ROADMAP/CHANGELOG atualizados no mesmo trabalho (CC-18), e verificação WebGL para geometria e UI (Chrome headless + SwiftShader).

## 3. Visão geral

```mermaid
flowchart LR
  F0[Fase 0 · Rede de segurança] --> F1[Fase 1 · Modularidade]
  F1 --> F2[Fase 2 · Modelagem do corpo]
  F1 --> F4[Fase 4 · Materiais]
  F2 --> F3[Fase 3 · Módulos v3: rodas e luzes]
  F3 --> F5[Fase 5 · Fechamento]
  F4 --> F5
```

Fases 2 e 4 não compartilham arquivos (geometria × `core/materials` + `contract.ts`) e podem rodar em paralelo em worktrees. Fase 3 depende da 2 por tocar `details.ts`/`sections.ts` (socket de farol, caixa de roda).

---

## 4. Fase 0 — Rede de segurança (sem mudança de comportamento)

| ID | Entrega | Critério de aceite |
| --- | --- | --- |
| 0.1 | **Golden hashes**: `tests/golden/car-geometry.json` com hash FNV-1a das posições/índices (quantizados a 0,1 mm) de cada peça de cada preset × LOD 0/1/2; `tests/golden/materials.json` com hash dos 3 mapas assados por preset de material × variante. Teste compara; atualizar só com `GOLDEN_UPDATE=1` (decisão explícita). | Falha com diff legível (preset, peça, LOD) quando a saída muda; verde no estado atual. |
| 0.2 | **Teste anti-deriva de docs**: contagens de parâmetros/presets do código comparadas com README, ROADMAP e ficha. | Quebra se alguém atualizar um lado só. (Números já corrigidos em 05/12: 72/33/39, 19 presets.) |
| 0.3 | **Migração mínima de receitas** (`migrateRecipe`, ROADMAP F0 pendente): receita com `generatorVersion` anterior recebe defaults das chaves novas e vira a versão atual com aviso "a geometria pode ter mudado". Hoje é rejeitada com `RECIPE_GENERATOR_VERSION_MISMATCH`. | Teste: receita v2 exportada hoje importa na v3; chave desconhecida continua erro. Pré-requisito da Fase 2 (risco 1 do dossiê). |
| 0.4 | **Script de medição** (`scripts/measure.ts`): tempo de bake por material (512 px), tamanho do GLB do carro padrão e triângulos por LOD. | Números gravados no CHANGELOG como baseline (bake ~330 ms; GLB ~6,5 MB; 36k/18k/9k). |

## 5. Fase 1 — Modularidade do carro (refatoração pura, saída idêntica)

Motivação medida: `details.ts` 1.458 linhas, `body.ts` 1.123, `interior.ts` 1.101 (e `ui/inspector.ts` 1.001); o limite de revisão do [CLEAN_CODE](CLEAN_CODE.md) é 350 linhas/arquivo, 40/função. Hard-codes de era e de estilo estão espalhados como `switch`/literais.

| ID | Entrega | Detalhe |
| --- | --- | --- |
| 1.1 | **`details.ts` → `details/`** por feature: `fascia.ts` (frente, grade, para-choque dianteiro), `rear.ts` (traseira, portal, placas, escapes/recessos), `aero.ts` (spoilers, splitter, difusor), `hardware.ts` (retrovisores, maçanetas, molduras, rack, saias), `special.ts` (F1, pioneiro, capota/targa, pop-up) e `index.ts` que só compõe. | Cada arquivo ≤ ~350 linhas; sem mudança de `partId`, ordem de peças ou materiais. **Entregue** (`d87707e`). |
| 1.2 | **`body.ts` e `interior.ts` idem**: `body/{lower-loft,greenhouse,panels,floor-wells}.ts`; `interior/{dash,steering,cabin-shell}.ts`. | Mesma regra. **Entregue** (`1918645`); sobra `body/build.ts` (818 linhas) e `interior/build.ts` (695) acima do limite brando. |
| 1.3 | **Tabelas de dados por era e estilo** em `model/families/ground/car/tables/` (era como dado, não como `switch`): raios de canto/roll, ombro, teto, `beltRise`, dimensões de para-choque, `REAR_ANGLES`. | Valores idênticos aos atuais; cada tabela com unidade e origem (CC-07). **Entregue** (`3f69db5`). |
| 1.4 | **Construtores de feature** com contrato único (`CarFeatureBuilder = (context) => readonly AddPartInput[]`, registrados em ordem em `generate.ts`), em vez de um fluxo monolítico. Adicionar/remover uma peça de estilo passa a ser registrar um construtor. | Ordem final das peças idêntica (golden); função `generate` < 40 linhas úteis. **Entregue** (`c2a070e`): 9 construtores em `features/registry.ts`, `generateCarAsset` com ~20 linhas úteis. |
| 1.5 | **Fronteira de módulos reforçada**: `tests/architecture.test.ts` ganha limite de tamanho (aviso acima de 350 linhas em `generators/ground/car/**`). | Vira regressão contra reaglomeração. **Entregue** (`f891c72`): só avisa, nunca falha. |

**Aceite da fase (cumprido em 07/12/2026):** golden 0.1 **inalterado** (e as 57 saídas preset × LOD byte a byte idênticas), 362/362 testes verdes, `npm run build` verde, `npm run build` verde, nenhuma mudança visual. Sem subir versão.

## 6. Fase 2 — Modelagem do corpo (muda geometria; sobe `generatorVersion` para 3 no fim)

| ID | Item do dossiê | Entrega | Critério de aceite |
| --- | --- | --- | --- |
| 2.1 | P0-2 | **Validador de proporções** em `validateCarSemantics` como `severity: 'warning'` (`CAR_PROPORTION_WHEELBASE`, `CAR_PROPORTION_HEIGHT_TIRE`): WB/L e H/Ø por segmento (Apêndice C.3), derivados de `bodyStyle` + dimensões; diagnósticos didáticos com `relatedPaths`. Mais `CAR_HEADLAMP_HEIGHT` (info, 0,55–1,20 m, ECE R48/FMVSS 108). | Teste: os presets dentro das bandas **ou** com exceção declarada em `tests/proportions.test.ts` (`F1` e `pioneiro` fora do segmento; altura/pneu só de `retro-ps1`, pela estética PS1; `tuner-rx7`, `conversivel-roadster`, `cupe-classico`, `eletrico-urbano` e `aventureiro` foram recalibrados na Fase 5, Tarefa 1); caso negativo (hatch WB/L 55%) gera aviso. **Entregue em 12/12/2026** (6 testes verdes; hatch urbano = abaixo de 4,0 m; coupé = altura < 1,40 m). |
| 2.2 | P0-3 | **Arquétipos corrigidos** (`archetypes.ts`, Apêndice C.5): hatch WB/L 0,61–0,65 · SUV piso 0,57 · pickup teto 0,63 · sedan 0,58–0,61 · balanços (hatch 0,47–0,60, sedan 0,42–0,50, SUV 0,47–0,55) · rake por era (bordas). Confirmar a definição de `frontOverhangRatio` no código antes de aplicar. | Sorteio gera hatch esportivo (RX-7/GR Yaris) e Golf; 200 receitas × 3 LODs sem erro (ADR-10). Muda o resultado do sorteio por seed (documentar no CHANGELOG). |
| 2.3 | P0-1 | **Perfil lateral por spline** (ADR-13 novo): `SideProfile` puro em `model/families/ground/car/profile.ts` — Bézier cúbico cowl → ápice do teto → fim do teto, e beltline como curva separada, com pontos de controle por `bodyStyle × rearShape` (Apêndice B.1/C.2, em % de L e % de H). Substitui a parábola de `cabinTopAt`/`computeHoodHeightAt` e a tabela `REAR_ANGLES`; corrige `sedan.sloped` 66° → ~58° e o fim do teto da picape (~71%). | Teste: curva contínua (C¹), monotônica onde deve, pontos de controle dentro das bandas por tipo; comparação lado a lado com Golf, Uno, Model Y e Hilux (captura WebGL + sobreposição de silhueta, erro < 5% de L nos pontos de controle). |
| 2.4 | G3/G10 | **Hard-codes → parâmetros** com default atual: `car.beltRiseMm`, `car.cPillarInsetM`, `car.archClearanceMm` (hoje `ARCH_CLEARANCE_METERS` 0,032; faixa por classe esportivo 20–30 / normal 30–45 / off-road 40–60), `car.windshieldInset`. | Default reproduz exatamente a geometria atual (golden da Fase 1 ainda passa antes do 2.3). |
| 2.5 | P0-4 | **Seis detalhes DrivAerNet++ (delta, default 0):** `car.diffuserAngleDegrees` (−8…+15), `car.rampAngleDegrees` (−8…+15), `car.trunklidAngleDegrees` (−8…+20), `car.rearWindowLengthMm` (−95…+150), `car.frontBumperLengthMm` (−25…+60), `car.archOffsetMm` (−25…+55). São *deltas*, não valores absolutos (Apêndice D.1). `randomPolicy: fixed`. | Para cada um: default 0 = golden; valor extremo gera malha válida (sem erro de winding/NaN) nos 5 estilos × 3 LODs. |
| 2.6 | P2-1/2 (parcial) | **Era própria do pioneiro** (`car.era: 'pioneer'`, rake 20–35° da vertical) para parar de acoplar "época de estilo" a "época histórica" (Apêndice A, anomalia do preset `pioneiro-1900`). Só se a decisão D3 for sim. | Preset migra sem mudar `car.noseShape`/`grille`; sorteio nunca escolhe `pioneer`. |

Fechamento: subir `CAR_GENERATOR_VERSION` para 3, atualizar golden **uma vez** (revisão visual obrigatória), CHANGELOG com "geometria mudou" e ADR-13.

Fora desta fase por falta de fonte: ângulos de pilar B/C, subida real da beltline e DLO medido (Apêndice C.6) — ficam como faixas de projeto ⚠️ com `shortcut:` e aparecem em "Limitações conhecidas".

## 7. Fase 3 — Módulos v3 (rodas e luzes)

Cada mudança sobe a `version` do módulo e é *aditiva* com default atual. Famílias futuras (moto, bicicleta, barco…) herdam daqui, então é a parte mais valiosa para a modularidade.

| ID | Módulo | Entrega |
| --- | --- | --- |
| 3.1 | `wheel-set` v3 (P1-2) | `wheels.offsetEtMm` (−20…+45; default por classe/tração; aviso a ±8 mm do OEM), `wheels.rearTireWidthMm` (stagger) e bitola dianteira/traseira separadas no `AxleSocket`, aro `eight-spoke` (Minilite), diâmetro do disco de 82% para ~68% do aro (B.3). |
| 3.2 | `lights` v3 (P1-1, G2) | `lights.headlampWidthFrac`, `headlampHeightMm`, `headlampCenterHeightMm`, `lights.lightBarFront`, `lights.taillampWidthFrac` (250–450 mm/lado), `drlStyle` ampliado (`eyebrow`, `four-point`, `light-bar`); faróis slim-LED < 75 mm. A fáscia passa a **validar** o socket em vez de definir o tamanho. Remove o teto fixo `min(0,20, …)` de `rearTaillampMaxWidth`. |
| 3.3 | `glazing` | Janela lateral fixa (quarter) com furo exato (pendência do ADR-11); só se couber sem recorte não convexo, senão fica registrada. |
| 3.4 | `seating` v2, 1ª fatia (P1-4) | `seating.hPointHeightMm` por classe (Apêndice B.4: esportivo 380–450, sedã/hatch 500–580, SUV 650–780, picape 850–1.050 mm) e avisos de headroom/legroom. **Depende de decisão D4** (entra antes ou depois dos materiais). |

Testes: isolamento de sub-seed entre módulos (`determinism.test.ts`), overrides só estreitam, sockets ocupados, LOD0 > LOD1 > LOD2.

## 8. Fase 4 — Materiais

Independente da geometria; protegida pelo golden `materials.json` (Fase 0).

| ID | Entrega | Critério de aceite |
| --- | --- | --- |
| 4.1 | **ADR-16 — convenção PBR** (camada única × base + clearcoat). Hoje: sólida rugosidade 0,16, metálica metalicidade 0,62 (aproximação de camada única). Decidir e documentar; ajustar `PAINT_FINISHES`/`MATERIAL_PRESETS` às faixas do Apêndice B.4: sólida base ~0,05 + clearcoat 0,95–1,0 (rug. 0,03–0,08) · cromo rugosidade 0,01–0,05 (hoje 0,07–0,10) · fosca 0,50–0,80 sem clearcoat · pneu 0,80–0,95 cinza-escuro · couro 0,64 (hoje 0,55) · vidro rugosidade 0–0,05 com IOR 1,52. | **Teste de invariantes PBR**: todo preset dentro da banda do seu tipo. Render lado a lado antes/depois (WebGL) anexado ao ADR. **Entregue** (12/12/2026; evidência: `tests/pbr-convention.test.ts`, ADR-16 e captura antes/depois). |
| 4.2 | **Ferrugem física:** onde há ferrugem o mapa metallicRoughness vai a metalicidade 0, rugosidade ~0,92 e cor (0,45; 0,22; 0,08) (B.4). Hoje `applyAging` só altera a cor. | Pixel teste: pixel enferrujado tem B (metal) ≈ 0 e G (rugosidade) ≈ 0,92. **Entregue** (12/12/2026; evidência: teste de pixel enferrujado em `tests/pbr-convention.test.ts`). |
| 4.3 | **Vidro correto no GLB:** `KHR_materials_ior` (1,52) e espessura; `alphaMode: BLEND` mantido. | `parseGlb` do teste de exportação lê a extensão. **Entregue** (12/12/2026; evidência: `tests/export-and-materials.test.ts` lê `KHR_materials_ior`). |
| 4.4 | **Receitas/presets novos** (ADR-02 + skill `procedural-material-porting`, com atribuição em THIRD_PARTY_NOTICES): disco de freio (ferro fundido, torneado radial + oxidação de superfície), borracha de pneu com flanco/ombro e cinza-escuro, desgaste por zona (sujeira embaixo, ferrugem em soleira e bordas — pela convenção V 0 = embaixo) e `paint` com sombreamento de cavidade barato. Presets de interior de cabine (couro costurado, madeira, alumínio escovado, carbono) **ficam para a edição profunda de interiores** do ROADMAP. | Determinismo (mesmo seed → mesmo hash), periodicidade em U sem costura, entrada no porting-log. **Entregue** (12/12/2026; evidência: determinismo, costura em U em `tests/design-and-migration.test.ts`, porting-log). |
| 4.5 | **Orçamento do bake** (ADR-02 pede revisão acima de 150 ms): perfilar `fbm`/Voronoi/flocos, reaproveitar campos de ruído entre os passes de cor/normal/mr, reduzir oitavas em LOD ≥ 1, compartilhar cache entre LODs; Huffman dinâmico no PNG. | Medido com `scripts/measure.ts`: bake 512 px ≤ 150 ms ou ADR-02 revisado com justificativa; GLB padrão menor que os 6,5 MB atuais. **Entregue** (12/12/2026; evidência: `scripts/measure.ts`, 10 de 12 presets ≤ 150 ms a 512 px e adendo no [ADR-02](decisoes/adr-02-materiais-cpu.md) para `metal-dark` e `seat-leather`; GLB padrão 5,98 → 4,84 MB). "Reduzir oitavas em LOD ≥ 1" não foi feito: o bake não depende do LOD, e os três já usam a mesma textura do cache. |
| 4.6 | **PS1 completo** (G10) só no viewport: vertex snapping + UV afim via `onBeforeCompile` em `rendering/materials`; exportação segue com texturas 64 px RGB555 (o efeito não é exportável). | Captura WebGL comparada ao checklist PS1 do dossiê (B.4); documentado como "efeito de viewport". **Entregue** (12/12/2026; evidência: `tests/ps1-viewport.test.ts` e captura `docs/research/capturas/ps1-viewport-2026-12-11.png`). |

## 9. Fase 5 — Fechamento

1. Verificação visual WebGL (Chrome headless + SwiftShader, uma sessão por vez): 20 presets em 3 ângulos, fechados e com painéis abertos; comparação com as âncoras reais (Uno, Golf, GR Yaris, RX-7, Hilux, Model Y).
   - **Feito (12/12/2026):** 20 presets em três vistas fechadas e duas com os painéis abertos. Seis defeitos achados e corrigidos (tabela "inspeção visual dos 20 presets" no [CHANGELOG](../CHANGELOG.md)), com testes em `tests/fitment.test.ts`.
   - **Feito (12/12/2026):** comparação com fotos dos carros reais. RX-7, GR Yaris e o elétrico saíam com cara de perua, e Fusca, Mini, Ka e Skyline não podiam ser montados: entraram arco do teto, fastback, anos 60, frente abaulada e para-lamas separados ([ADR-20](decisoes/adr-20-silhuetas-classicas.md)) e nove presets de referência real.
   - **Corrigido (12/12/2026):** o banco traseiro entrava na caixa de roda em seis presets e aparecia ao lado do pneu no `car.cupe-classico` (`tests/fitment.test.ts`, "cabin against the wheel arches").
2. `npm test`, `npm run build`, golden atualizado com revisão humana.
   - **Tarefa 1 — rodas (feita em 12/12/2026, `generatorVersion` 16):** aro/largura/perfil de `tuner-rx7` (19" 255/40, altura/pneu 2,010), `conversivel-roadster` (19" 245/40, 2,034), `cupe-classico` (15" 205/75, 2,004), `eletrico-urbano` (16" 185/55, 2,541) e `aventureiro` (15" 175/70, 2,556) entram na banda; `retro-ps1` (2,668) fica como exceção declarada. Goldens regerados (geometria só nos cinco; materiais nos 20, pela semente derivada da versão); triângulos máximos 50 810 / 18 521 / 8 837 contra 80 000 / 20 000 / 10 000. Detalhes e antes → depois no [CHANGELOG](../CHANGELOG.md).
3. Documentos: ficha `ground.car` (§4 parâmetros, §9 aceite), fichas de `wheel-set`/`lights`/`glazing`/`seating` (mudanças v3), **ADR-13** (perfil lateral por spline), **ADR-14** (PBR), `materials/README.md` e `porting-log.md`, ROADMAP (marcar só com evidência), CHANGELOG `0.4.0` com "Evidência" e "Não verificado".
4. Papéis do AGENTS.md: *Revisor de contratos* (diff de `model/assets/*`, módulos e registro) e *Verificador de docs* ao fim de cada fase.

## 10. Depois (continuação, fora deste lote)

Em ordem do dossiê: estimador de Cd v1 com incerteza (P1-3, ±0,02, nunca 3 casas) · colisores por caixas e `asset.metrics` no GLB (P1-5) · estrutura do chassi e layout motriz (P2-1; agora `chassis.structure`, `powertrain.enginePosition` e `powertrain.drivenAxles` no [plano de física](PHYSICS_PLAN.md)) · novos `bodyStyle` (minivan, roadster, kei, cupê/fastback como famílias — P2-2) · PS1/receita com pose · regressão visual automatizada Playwright + SwiftShader (P2-4) · Latin Hypercube opcional (P2-5) · edição profunda de interiores e editor de vinil (já no ROADMAP) · e depois as famílias P0 do dossiê: `ground.motorcycle` + `ground.bicycle` (abrem `wheel-set` v3 de raios + sweep) e `water.boat` (abre `hull` v1).

## 11. Riscos e como o plano os cobre

| Risco | Cobertura |
| --- | --- |
| Refatorar quebra geometria sem ninguém ver | Golden hash (0.1) obrigatório antes da Fase 1. |
| Receitas salvas deixam de abrir após `generatorVersion` 3 | Migração mínima (0.3) antes da Fase 2. |
| Parâmetro novo muda o sorteio de todos os outros | Default = comportamento atual, `subSeedComponent`/`randomOrder` próprios, teste de independência (CC-08). |
| Spline degrada carros que hoje são bons (Uno, Golf, RX-7 batem a 1%) | Pontos de controle em bandas medidas; comparação com âncoras; golden revisado por humano. |
| Números ⚠️ tratados como fato | Rótulo `shortcut:` no código e seção "Limitações conhecidas"; calibração por blueprint fica pendente (Apêndice C.6). |
| Bake > 150 ms e GLB grande | Fase 4.5 com medição antes/depois. |
| 11 de 22 segmentos de proporção com n = 1 | Bandas viram *warning*, nunca erro; adicionar 2ª âncora por segmento quando houver fonte. |

## 12. Decisões que dependem do mantenedor

| ID | Pergunta | Recomendação |
| --- | --- | --- |
| D1 | Receitas antigas após a v3: aceitar que a silhueta mude (migração com aviso) **ou** manter um parâmetro `car.profileMode: legacy` indefinidamente? | Sem modo legado: migração com aviso; um modo legado dobra a superfície de teste. |
| D2 | Fazer a Fase 1 (dividir arquivos) **antes** da Fase 2? | Sim — com o golden, é o único jeito de saber o que a spline mudou. |
| D3 | Criar `car.era: 'pioneer'` (2.6) e baixar a altura do preset `tuner-rx7` para ~1,30 m, ou só declarar as exceções? | Criar a era e baixar o RX-7; exceção declarada só para F1 (estilização). |
| D4 | `seating` v2/H-point (3.4) entra neste lote ou depois dos materiais? | Depois dos materiais: não bloqueia nada e aumenta o escopo. |
