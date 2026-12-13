# Roadmap | VehicleCraft

Estado: **F0 + P0 (`ground.car`: 5 carrocerias, 2–5 portas, animação e pinturas) entregues em 03/12/2026 (v0.2.0)**, aguardando revisão do mantenedor. Catálogo e prioridades: [docs/vehicles](docs/vehicles/README.md). Só marque caixas com evidência (teste, build, captura).

## F0 — Fundação

- [x] Contratos: receita, resultado, pivôs nomeados, sockets, eixos, diagnósticos (`src/model/assets/contract.ts`).
- [x] Schema em 3 camadas com composição explícita e overrides que só estreitam (ADR-01) — `tests/schema-and-validation.test.ts`.
- [x] PRNG e sub-seeds isoladas por dono — `tests/determinism.test.ts`.
- [x] Motores: loft de estações, torno, painel/contorno, assembly com conversão de pivô/eixo/escala.
- [x] Materiais na CPU portados do GLSL Studies + bake PNG no GLB (ADR-02) — `tests/export-and-materials.test.ts`.
- [x] Registro de 29 comandos (inclui `pose.get|set|reset` e inspeção diegética `asset.getInspectionAreas`/`session.inspect`) com teste de sucesso e erro — `tests/commands.test.ts`, `tests/inspection-areas.test.ts`.
- [x] Gates de arquitetura: camadas, ciclos, famílias isoladas, módulos sem família, geradores headless — `tests/architecture.test.ts`.
- [x] UI no padrão visual do VehicleCraft Studio (tokens do PropCraft, `src/ui/`): barra superior fixa com métricas, busca `Ctrl+K`/`/`, `Restaurar`, ajuda, tema claro/escuro e `Exportar 3D`; pílula superior flutuante (`Undo/Redo`, `Ocultar UI` atalho `U`, `Estilo`, `Estúdio`, `Perspectiva / Orto`), bússola `N/E/S/W`, barra inferior agrupada (`Pan/Orbit`, zoom/enquadrar, captura PNG, animações, grade/wireframe/overlays), painel "Personalização" com 5 abas e **cards de parte** com miniatura offscreen + cache + ícone SVG, teclado, fallback sem WebGL e responsividade mobile `390 px`.
- [x] Pontos de inspeção diegéticos no viewport (áreas derivadas do contrato em `src/core/inspection-areas.ts`, menu Inspecionar/Abrir·Fechar, realce ao inspecionar, chip de saída; ligados/desligados por `showInspectionPoints`) — `tests/inspection-areas.test.ts`; capturas WebGL em 12/12/2026.
- [ ] UI: salvar presets do usuário, exportar OBJ e Viewer HTML (existem no PropCraft, fora do slice).
- [x] Exportação GLB 2.0 + receita JSON com round-trip.
- [ ] Bridge MCP stdio fino sobre o registro (como no PropCraft).
- [ ] Workflow de CI + GitHub Pages (`base: './'` já configurado).
- [x] Script versionado de verificação WebGL: `scripts/capture.mjs` + `tools/capture/` (Chrome + SwiftShader via DevTools, sem dependência nova).
- [ ] Regressão visual automatizada (comparar capturas com uma base).
- [x] Migração de receitas entre `generatorVersion` (versões anteriores da mesma família, aviso `RECIPE_MIGRATED`) — `tests/design-and-migration.test.ts`.
- [x] Compressão do PNG (LZ77 + Huffman dinâmico, RGB quando opaco); GLB do carro padrão em 4,84 / 3,47 / 2,80 MB (LOD 0/1/2) com 3 mapas por material (medido em 12/12/2026; era 5,98 / 4,51 / 3,72 MB com Huffman fixo).

## P0 — `ground.car`

- [x] 112 parâmetros (54 próprios + 58 herdados), 29 presets (incluindo `Besouro (Fusca)`, `Mini clássico`, `Cupê JDM (Skyline R34)`, `Carro base`, `Sedã esportivo (Lancer Evolution)`, `Roadster conversível`, `Tuner Pop-Up (RX-7)`, `Perua (6 lugares)`, `Fórmula 1 (Monoposto)` e `Pioneiro clássico (1900)`), LOD0–2 dentro do orçamento (80k/20k/10k).
- [x] Hatch, sedã/cupê, perua, SUV e picape; 2, 3, 4 e 5 portas com paridade pela tampa traseira (ADR-11); opções de teto (`car.roofType`: rígido, conversível aberto, capota de lona, targa e cockpit aberto).
- [x] Customização estilo Need for Speed / Juiced 2: capôs (`car.hoodStyle`), saias laterais (`car.sideSkirtStyle`), frisos laterais (`car.moldingStyle`), linhas de caráter esculpidas/canal, grades duplo rim e latão vintage, para-choques tuner com splitter e recessos embutidos para os escapamentos, aerofólios ducktail, GT-wing e asa F1, faróis escamoteáveis (`popup` estilo RX-7), aros raios duplos, borda profunda, turbofan aero e raiados clássicos, escapes quádruplos GT e canhão JDM, e banco dianteiro inteiriço de 6 lugares (`3+3`).
- [x] Portas, capô, porta-malas/tampa/caçamba e teto solar como painéis com pivô; interior e bancos visíveis e assoalho/caixas de roda 100% vedados sem vãos (ADR-09, ADR-11).
- [x] Botão Play/Pause na barra inferior do viewport para animação demonstrativa (portas abrindo/fechando e pneus/rodas girando) + filtros de modelos prontos estilo PropCraft.
- [x] 7 canais de luz (+ neblina) e 16 clipes padrão; aba "Animação" e comandos `pose.*`.
- [x] Animações: o botão ▶ lista as animações prontas (volta e vitrine), cada uma com loop e play/pause, e "câmera gira com o carro"; clipe `drive` (manobra de 16 s: zigue-zague, reta, drift em meia-volta e retorno ao ponto inicial, rodas esterçadas) no viewport e no GLB; câmera acompanha e aceita rotação manual (ADR-17) — `tests/drive.test.ts`; [volta](docs/research/capturas/arrancada-2026-12-05.png), [menu e câmera](docs/research/capturas/animacoes-2026-12-05.png). Falta: luzes de freio/seta durante a manobra, velocidades e raios revisados pelo mantenedor.
- [x] 7 acabamentos de pintura e 7 envelopamentos; mapas de cor, normal e metallicRoughness no viewport e no GLB.
- [x] Sorteio coerente por carroceria e época (ADR-10): 200 receitas × 3 LODs sem erro de geometria.
- [x] Uso real de `wheel-set`, `lights`, `glazing`, `powertrain`, `seating`.
- [x] Verificação visual WebGL via Chrome headless + SwiftShader (o navegador embutido do ambiente não tem WebGL).
- [ ] Revisão estética e de proporções pelo mantenedor.
- [ ] Janelas laterais fixas (quarter) com furo exato (hoje sobre a pintura; ADR-11).
- [x] Estilo de viewport PS1 completo: vértices encaixados numa grade de 240 linhas e UV afim no mapa de cor, além das texturas 64 px RGB555 e do sombreamento facetado (ADR-02, adendo de 11/12/2026) — `tests/ps1-viewport.test.ts`; [captura](docs/research/capturas/ps1-viewport-2026-12-11.png). Profundidade e sombras não são encaixadas.

## Em planejamento — Modelagem, modularidade e materiais do `ground.car` (v0.4)

Plano completo, critérios de aceite e decisões pendentes: [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md). Fonte de números: [dossiê](docs/research/dossie-pesquisa.md) (AGENTS.md e ADRs prevalecem).

- [x] **Fase 0 — rede de segurança:** feito em 05/12: golden de geometria e materiais (`tests/golden.test.ts`), anti-deriva de docs (`tests/docs-drift.test.ts`), medição (`scripts/measure.ts`), migração de receitas (`RECIPE_MIGRATED`) e captura WebGL (`scripts/capture.mjs`).
- [x] **Fase 1 — modularidade (saída idêntica):** feito em 07/12: `details.ts`, `body.ts` e `interior.ts` divididos por feature (`d87707e`, `1918645`), tabelas de era/estilo como dado (`3f69db5`), aviso de 350 linhas (`f891c72`) e construtores de feature com contrato único (`c2a070e`). Golden inalterado, 362 testes. Sobra opcional: dividir `body/build.ts` e `interior/build.ts`, ainda acima de 350 linhas.
- [ ] **Fase 2 — modelagem do corpo (`generatorVersion` 3):** feito em 05/12 (testes + capturas): arquétipos corrigidos, cowl e capô nas faixas do dossiê, nariz elíptico em perfil e planta, seção em barril com ombro, fáscia e para-choque proporcionais, vidro traseiro do sedã. Perfil do teto por pontos de controle (ADR-13, `generatorVersion` 5): ápice à frente, queda traseira por tipo, filetes C¹. Deformações no estilo DrivAerNet++ (2.4/2.5, ADR-14: para-lama, colunas, difusor, rampa, tampa, para-choque) em `generatorVersion` 7. Planta em gota (`noseTaperPct`, `tailTaperPct`) e retrovisores/maçanetas DrivAerNet C/F (ADR-19) em `generatorVersion` 8. Para-lama como flange cheio até a ponta (sem bolhas em volta do eixo) em `generatorVersion` 9. Conversível, targa e monoposto corrigidos (capota atrás dos bancos, sem peças soltas, teto aberto só com 2 portas) em `generatorVersion` 10. Superfície sem "lata soldada" (normais por ângulo e soldadas nas emendas, vinco sem degrau sobre o farol, fresta única no pilar B) e maçaneta/pé do retrovisor assentados na pele em `generatorVersion` 11. Estações do loft sem fatias finas nem órfãos, cantos da planta por flecha, teto graduado, base da cabine seguindo a carroceria e concha da maçaneta seguindo a pele em `generatorVersion` 12. Coroa do capô e do teto como curva contínua tangente ao ombro (ADR-08, emenda 5) em `generatorVersion` 13. Trilhos do capô na linha de corte real (sem riscos nos cantos do hot-hatch) em `generatorVersion` 14. Validador de proporções por segmento (2.1, 12/12): `classifyProportionSegment` escolhe a banda do dossiê (C.3) e `CAR_PROPORTION_WHEELBASE`/`CAR_PROPORTION_HEIGHT_TIRE` avisam fora dela; cinco dos seis presets com altura/pneu fora da banda tiveram aro/largura/perfil recalibrados em 12/12 (`generatorVersion` 16; tuner, roadster e cupê clássico ganharam diâmetro, elétrico urbano e aventureiro perderam; ver Fase 5) e só o `retro-ps1` segue como exceção declarada. Falta: gota completa (estufa afinando para trás, exige vidro lateral não plano) · encurtar o para-brisa dos hatches, cujo topo a 44–54 % impede o ápice na faixa de 42–50 % (por parâmetro: inclinação e dash-to-axle) · calibrar `ROOF_PROFILE` por blueprint.
- [ ] **Fase 3 — módulos v3:** feito em 05/12: `lights` v3 com lâmpadas embutidas (recorte da lataria + alojamento) e `lights` v4 com farol escamoteável real (bolsão recortado no bico, tampa rente, pivô `headlamps` com abertura calculada, clipe `headlamps_open`; `tests/popup.test.ts`). `wheel-set` v4: offset ET, pneu traseiro mais largo com bitola por eixo, aro de 8 raios, disco a 68 % (`tests/wheels.test.ts`). `lights` v5 (gramática de farol e lanterna, DRL `eyebrow`/`four-point`/`light-bar`, LED fino < 75 mm) e `seating` v2 (ponto H com avisos). `lights` v6: barra de luz dianteira (`lightBarFront`). `wheel-set` v5: pneu fechado com talão assentado no flange do aro (sem vão nem aro flutuando); v6: calota dentro do pneu e lábio do aro sem dobra em 12"/13". `lights` v7: 8 estilos novos de lanterna traseira, incluindo a barra de ponta a ponta na tampa ([pesquisa](docs/research/lanternas.md)). Falta: quarter com furo exato · aviso de ET fora do padrão de fábrica.
- [x] **Fase 4 — materiais:** feito em 05/12: poeira com canais de chuva (wear/09), disco em ferro fundido (metals/05), ponteira com óxido (thermal/02), cromo e couro calibrados; ferrugem física já existia. IOR do vidro (1,52) e das lentes (1,56) no viewport e no GLB (`KHR_materials_ior`) e PS1 completo no viewport, em 11/12. Convenção PBR ([ADR-16](docs/decisoes/adr-16-convencao-pbr.md): metal binário, pintura em camadas, mapa assado como verdade), cavidade da pintura e ferrugem de borda (4.4) e pneu cinza-escuro em 12/12. Orçamento do bake e PNG menor (4.5) em 12/12: 10 dos 12 carros medidos ≤ 150 ms a 512 px, exceções justificadas no [ADR-02](docs/decisoes/adr-02-materiais-cpu.md).
- [ ] **Fase 5 — fechamento:** verificação WebGL dos 29 presets, fichas, ADRs, CHANGELOG 0.4.0. Recalibração de aro/largura/perfil feita em 12/12 (`generatorVersion` 16, goldens regerados, `tests/proportions.test.ts` e `tests/golden.test.ts` verdes, orçamento de triângulos intacto): `tuner-rx7` 19" 255/40, `conversivel-roadster` 19" 245/40, `cupe-classico` 15" 205/75, `eletrico-urbano` 16" 185/55, `aventureiro` 15" 175/70; `retro-ps1` fica como exceção declarada (estética PS1, altura/pneu 2,67). Os presets da época (vinte) foram inspecionados em WebGL em 12/12 (três vistas fechadas e duas com painéis abertos) e os defeitos achados foram corrigidos, com testes em `tests/fitment.test.ts`: banco traseiro e painel na caixa de roda, vidro traseiro baixo, vedação da tampa furando a pintura, retrovisor solto no conversível e frestas junto aos pés. Comparação com fotos dos carros reais feita em 12/12 ([ADR-20](docs/decisoes/adr-20-silhuetas-classicas.md)): arco do teto, fastback, anos 60, frente abaulada e para-lamas separados; nove presets novos (Fusca, Mini clássico e moderno, Gol G2, Ka, 205, 206, Skyline R34, Opala), RX-7 com fastback em 17" 235/40 e hot hatch recalibrado pelo GR Yaris. Falta: a revisão estética do mantenedor e as lacunas listadas na §5 da [ficha do carro](docs/vehicles/families/ground.car.md#5-presets).

## Modo Dirigir (ADR-18)

- [x] Circuito traçado do desenho do mantenedor, barreiras, 5 lombadas, física arcade, WASD/setas e freio de mão, câmera de perseguição, texturas do GLSL Studies — `tests/play.test.ts`; [capturas](docs/research/capturas/play-2026-12-05.png), [mapa](docs/research/pista/circuito-3d.png).
- [ ] Revisão da sensação de direção e da câmera pelo mantenedor em GPU real.
- [ ] Toque e gamepad · som de motor e pneus · cronômetro de volta · marcas de pneu.
- [ ] **Física por carro (ADR-21, provisória; caminho A confirmado em 12/12):** peso, suspensão, tração e motor derivados da receita, arcade e sem biblioteca — desempenho por carro e suspensão visível entram aqui. Feito em 12/12: [dossiê](docs/research/fisica-veicular.md), [plano em 6 fases](docs/PHYSICS_PLAN.md), [avaliação de 7 repositórios de referência](docs/research/referencias-fisica-externas.md) e Fase 0 (fichas [`chassis`](docs/vehicles/modules/chassis.md) e [`suspension`](docs/vehicles/modules/suspension.md), extensões de `powertrain` e `wheel-set`, conflito de rigidez resolvido, lacunas com dono). **Fase 1 feita em 12/12** (massa, centro de massa e distribuição de peso derivados; módulo `chassis` v1; `powertrain` v5 com `enginePosition` e `drivenAxles`; aviso `CAR_MASS_OUT_OF_CLASS`; `generatorVersion` 17; `STRUCTURE_MASS_FACTOR` preenchido em 13/12 em `design-range`; evidência no [CHANGELOG](CHANGELOG.md)). **Fase 2 feita em 12/12** (módulo [`suspension`](docs/vehicles/modules/suspension.md) v1; derivação pura de rigidez, amortecimento, curso físico × visual, ângulos e Ackermann em `src/model/physics/suspension.ts`; aviso `CAR_SUSPENSION_ARCH_CLASH`; fonte única de esterço máximo; constante morta removida; `generatorVersion` 18; `tests/physics-suspension.test.ts` e evidência no [CHANGELOG](CHANGELOG.md)). **Fase 3 feita em 13/12** (módulo `powertrain` v6 com `outputClass` e `gearingProfile`; pneu com μ e Crr por `treadPattern`, curvas de motor e marchas e deslocamento de massa por classe; dinamômetro headless em `src/model/physics/dyno.ts` com 0–100, 400 m e velocidade máxima; `generatorVersion` 19; `tests/physics-powertrain.test.ts`, `tests/dyno.test.ts` e evidência no [CHANGELOG](CHANGELOG.md)). **Fase 4a feita em 13/12** (recalibração com fontes primárias para μ/Crr, pisos de massa SUV/sedã, frações de CG NHTSA, inércia de guinada `Iz = k·m·a·b` em `src/model/physics/mass.ts`, âncoras `dossie` de motor/marchas com final `long` em 3,60; estimador de Cd v1 em `src/model/physics/aero.ts` + `ground/car/aero.ts` com avisos `CAR_CD_OUT_OF_SCOPE` e `CAR_CD_HIGH`; motorização coerente nos 29 presets com `mid`/`rear` liberados na escolha manual; `metadata.physics` / `VehiclePhysicsSummary` v1 no contrato `AssetMetadata`; `generatorVersion` 20; evidência no [CHANGELOG](CHANGELOG.md)). **Pendente de decisão do mantenedor:** o 0–100 do carro padrão mede 7,20 s com pneu `street` a μ 0,90 e fator de massa girante em 1 (`TODO(human)` em `src/model/physics/rotating-mass.ts`), abaixo da faixa de sanidade de 8–14 s ([ficha do powertrain](docs/vehicles/modules/powertrain.md#tabelas-e-dinamômetro-v6)). **Fase 4b feita em 13/12** (`stepDrive` com física no Modo Dirigir: motor, marchas automáticas, cargas por eixo e por roda, círculo de atrito, freios com freio de mão e freio-motor, guinada com a inércia real; `src/model/play/drive-dynamics.ts` e `drive-dynamics-step.ts`; carro sem `metadata.physics` segue o arcade bit a bit; `tests/drive-physics.test.ts`, `tests/play.test.ts` e evidência no [CHANGELOG](CHANGELOG.md); o **julgamento de sensação em GPU real segue do mantenedor**). **Fase 5 feita em 13/12** (comandos `physics.describe`/`physics.dyno`/`family.describe` com faixas recomendadas, grupo `chassis` e aba Chassi, ficha técnica comparativa, sala de dinamômetro 3D com gráfico sondável e curva-fantasma, HUD do Dirigir com telemetria da 4b, `extras.vehiclecraft.physics` no GLB; evidência no [CHANGELOG](CHANGELOG.md)). **Calibração pós-4b feita em 13/12** a pedido do mantenedor: esterço limitado pelo grip da superfície do eixo dianteiro (`STEER_GRIP_FRACTION`), superfícies por zona (asfalto/zebra/cascalho solto/grama) com fatores pesquisados no [dossiê](docs/research/fisica-veicular.md#superfícies-da-pista--pesquisa-13122026), pista redesenhada como Interlagos ~20% mais larga com anéis de cascalho e cenário gerado pelos projetos irmãos (FloraGen/PropCraft/PolyCraft). **Fase 6 feita em 13/12** (docs sincronizadas; ADR-21 `aceita` com testes e capturas em "Evidência"). Pendências do mantenedor: `TODO(human)` da massa girante, faixa de 8–14 s do 0–100 e julgamento subjetivo da direção em GPU real (lacuna 10).

## Proposta — Catálogo de peças, carrocerias e interiores

Referência: [catálogo de 99 entradas](docs/research/catalogo-pecas/README.md) · [análise](docs/research/catalogo-pecas/ANALISE.md) · [matriz por entrada](docs/research/catalogo-pecas/MATRIZ.md). **Ordem proposta, aguardando o mantenedor.** Cada onda precisa de ficha atualizada antes de implementar.

- [ ] **Onda 1 — modularidade:** a Fase 1 acima, mais vocabulário de época como tabela de dados.
- [ ] **Onda 2 — arquétipos e presets** que já cabem no schema (região × época × carroceria como dados).
- [ ] **Onda 3 — épocas e silhueta:** anos 1950–1970 em `car.era`; cupê, fastback, notchback e SUV cupê. Parcial: `sixties`, `fastback`, frente `domed`, teto em arco e para-lamas separados entraram com a [ADR-20](docs/decisoes/adr-20-silhuetas-classicas.md) (13/12/2026); faltam anos 50 e 70, notchback e SUV cupê.
- [ ] **Onda 4 — frente:** disposição da grade (separada ou contendo os faróis), contorno e quantidade de lâmpadas; barra de teto.
- [ ] **Onda 5 — peças externas:** medidas contínuas de aerofólio, capô, para-choque, retrovisor, teto solar e faixa branca.
- [ ] **Onda 6 — cabine:** módulo `cockpit` (decisão pendente: exige ADR e ficha).
- [ ] **Onda 7 — topologia nova:** tipos de porta, chassi, minivan, microcarro e limites de dimensão maiores.

## Planejamento Futuro — Edição Profunda de Interiores (`seating` v2 + `cockpit` v1)

- [ ] **Geometria interna de alta definição:** modelagem subdividida para painel frontal (cluster de instrumentos analógico/digital por época, difusores de ar com aletas, porta-luvas, console central com freio de mão, coifa de câmbio e porta-copos), forros de porta esculpidos (apoio de braço, puxador interno, grade de alto-falante e comandos de vidro) e pedaleira (acelerador, freio e embreagem).
- [ ] **Customização de cabine:** parâmetros dedicados para formato de volante (`3-spokes-sport`, `flat-bottom`, `vintage-wood`, `formula-yoke`), acabamento do painel (`soft-touch`, `carbon-trim`, `brushed-aluminum`, `wood-veneer`), cor de costura, iluminação ambiente interna (LED nos pés e frisos) e gaiola de proteção (`roll-cage` para variantes tuner/pista).
- [ ] **Câmera interna ("Visão do Motorista"):** preset de câmera dedicado dentro da cabine com FOV ajustado para edição direta de volante, cluster e bancos.

## Planejamento Futuro — Editor de Vinil e Decalques em Camadas SVG/PNG (Referência: Need for Speed & Forza Horizon 4/5)

- [ ] **Pilha de camadas de vinil determinística (`base.vinylLayers`):** suporte a múltiplas camadas ordenáveis (mover para cima/baixo, agrupar, duplicar, espelhar esquerda↔direita, bloquear, opacidade, blend mode e máscara de acabamento própria: fosco sobre pintura metálica, cromo sobre fosco, etc.).
- [ ] **Importação e biblioteca de vetores/bitmaps (SVG e PNG):** upload local sanitizado de SVGs/PNGs e biblioteca integrada de formas geométricas, listras de corrida, flames, tribais, números de competição, emblemas e decalques de patrocinadores fictícios inspirados em *Need for Speed (Underground 2 / Most Wanted / Heat)* e *Forza Horizon 4/5*.
- [ ] **Projeção planar por zona e gizmo interativo no viewport 3D:** mapeamento UV por zona de projeção (`top/hood-roof-deck`, `left-side`, `right-side`, `front-bumper`, `rear-bumper`) com controles interativos de translação `(u, v)`, escala `(sx, sy)`, rotação `(θ)` e recorte sem distorção nas bordas de caixa de roda.
- [ ] **Bake headless no atlas do GLB (ADR-02):** rasterização determinística na CPU compondo todas as camadas de vinil nos mapas `baseColor`, `normal` e `metallicRoughness` para exportação GLB 100% autocontida.

## P1

- [x] `ground.car` estilos de carroceria: sedã, perua, SUV, picape (`car.bodyStyle`) e variantes conversível/targa/monoposto F1/pioneiro 1900 (`car.roofType`, `car.noseShape`).
- [ ] `ground.motorcycle`, `ground.bicycle` (motor de sweep para quadro tubular; `wheel-set` v2 com aro raiado e roda central).
- [ ] `water.boat` (módulo `hull`).
- [x] Módulo `seating` (v1, carro, incluindo banco dianteiro inteiriço de 6 lugares `3+3` e monoposto central) e interior visível. Layouts de moto, ônibus e barco: pendentes.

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
