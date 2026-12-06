# Changelog

Histórico factual. Formato: data, o que mudou, evidência.

## 0.4.0 — 05/12/2026 (não publicada)

### Alterado — clipe "Dar uma volta" vira uma manobra (ADR-17)

- **Nova coreografia, 16,1 s:** o carro arranca, **guia um pouco para um lado e para o outro** (zigue-zague de ±2 m, 36 m), segue **em frente**, faz um **drift em meia-volta** (corpo até 38° além do rumo, contra-esterço, traseiras girando mais rápido), volta pela reta e **faz a segunda meia-volta para estacionar onde começou, de frente para onde começou** (posição e rumo fecham em zero). Antes era um círculo rígido de 8 s.
- **Planejador puro** (`planDrive` em `generators/shared/drive-motion.ts`): rota em metros para um entre-eixos de 2,65 m, escalada pelo carro; velocidades, aceleração e frenagem integradas a 240 Hz e gravadas a 30 chaves/s (posição, rumo, derrapagem, esterço, rolagem das rodas dianteiras e traseiras). `launchCurve` e `driveProgress` foram removidos.
- **Piso e grade acompanham o carro** durante clipes com movimento (a grade anda em células inteiras para não "deslizar"), já que a rota passa dos 40 m.
- **Interface:** o interruptor e a linha na aba "Movimento" perderam o "(8 s)" do rótulo.
- **Evidência:** `tests/drive.test.ts` reescrito (plano fecha em casa, passa pelos dois lados, derrapa com contra-esterço, sem saltos entre quadros; clipe com rodas sempre para a frente, esterço dentro dos limites, escala e eixo); 223/223 testes, typecheck e build verdes; Chrome + SwiftShader tocando o clipe sem erros no console (quadros em 3,6 s, 4,6 s, 6,2 s e o retorno ao ponto inicial). Mapa da rota: [drive-route.svg](docs/research/capturas/drive-route.svg).
- **Não verificado:** fluidez em GPU real (SwiftShader leva até 10 s para entregar uma captura no meio do clipe, o relógio segue em tempo real); drift visto de lado por muitos quadros; GLB em leitor externo; as rodas internas e externas usam a mesma rolagem na curva.

### Alterado — carro inicial

- **O estúdio abre no "Sedã esportivo (Lancer Evolution)"** (`car.evo-sedan`, `INITIAL_PRESET_ID`): sedã de 4 portas nas proporções do Mitsubishi Lancer Evolution X (4,51 × 1,81 × 1,48 m, entre-eixos 2,65 m), capô ventilado, saias, asa GT, aro 18 de raios duplos com pinças vermelhas, banco esportivo e **pintura limpa** (`base.wear`, `base.dirt` e `base.rust` em 0). Antes abria no padrão do esquema (um hatch com desgaste 0,1 e sujeira 0,15).
- O padrão do esquema e o preset `Carro base` não mudaram: os outros 19 presets seguem idênticos (golden só ganhou o preset novo).
- **Evidência:** `tests/initial-car.test.ts`; 220/220 testes, typecheck e build verdes; app aberto em Chrome + SwiftShader sem erros no console ([captura](docs/research/capturas/carro-inicial-evo-2026-12-06.png)). Dois testes de `tests/commands.test.ts` passaram a partir do `Carro base`, porque dependiam do hatch inicial.
- **Limites:** a silhueta vem do gerador atual; os para-lamas ainda saem como "pontões" (tema da planta em gota, em outro branch).
- **"Restaurar"** (`session.resetParameters`) volta ao Evolution, mantendo semente, estilo, LOD e parâmetros travados; antes voltava ao padrão do esquema (hatch).

### Adicionado — modo Dirigir (ADR-18)

- Botão **"Dirigir"** na viewport: circuito traçado do desenho do mantenedor, barreiras que seguram o carro e **5 lombadas** que o inclinam e o freiam.
- **Controles:** W/↑, S/↓ (freia; parado, ré), A D/← →, Espaço/Shift (freio de mão), Esc.
- **Câmera de corrida:** mola criticamente amortecida, olha para onde o carro vai, recua e abre o campo de visão com a velocidade, olhar livre com o mouse que volta sozinho.
- **Materiais** portados do GLSL Studies: asfalto, grama, concreto e pintura de lombada ([registro de porte](docs/materials/porting-log.md)).
- **Ajustes pedidos durante o desenvolvimento:** pista alargada de 10,9 para 15,6 m; a câmera presa ao rumo (que "chicoteava") foi substituída.
- **Evidência:** `tests/play.test.ts` (física, 400 s de teclas aleatórias sem sair da pista, lombadas, câmera a 30 e 120 qps, texturas sem emenda); Chrome + SwiftShader dirigindo com teclas e mouse, sem erros no console: [capturas](docs/research/capturas/play-2026-12-05.png).
- **Não verificado:** GPU real, fluidez e sensação de direção; Firefox/Safari; tela de toque; carros muito escalados.

Redesenho da modelagem do carro e materiais novos, guiados pelo [dossiê de pesquisa](docs/research/dossie-pesquisa.md) e pelo [plano](docs/IMPLEMENTATION_PLAN.md). `ground.car` `generatorVersion` 7; `lights` v5; `seating` v2; `wheel-set` v4; `glazing` e `powertrain` v3.

### Adicionado — animações: volta em círculo, menu, loop e câmera (ADR-17)

- **Clipe `drive` ("Dar uma volta"):** na primeira versão, um círculo completo de 8 s (hoje uma manobra de 16 s, veja acima). Exportado no GLB como translação e rotação do nó raiz (`AnimationTarget` `root`).
- **Menu no botão ▶ da viewport:** só as animações prontas ("Dar uma volta" e "Vitrine: portas e rodas"), cada uma com botão de **loop** e de **play/pause**; mais "Câmera gira com o carro" e "Parar e voltar ao início". A vitrine virou clipe (`showcase`), também no GLB.
- **Reprodução genérica:** `pose.set { "pose": { "clip": "drive", "paused": false, "loops": { "drive": true } } }`; clipes de abrir seguram o último quadro, ou vão e voltam em loop.
- **Câmera:** acompanha o carro e aceita arraste e zoom durante a animação; novo ajuste `cameraFollowsHeading`.
- **Corrigido durante o desenvolvimento:** a câmera parava no meio do retorno por falta de um último quadro.
- **Histórico do pedido:** a primeira versão era ida e volta em linha reta; foi invertida e depois substituída pela volta em círculo, a pedido do mantenedor.
- **Evidência:** `tests/drive.test.ts`; Chrome + SwiftShader pelos botões do menu e com arraste de mouse (em pausa, 0 % de pixels mudam em 2 s), sem erros no console: [volta](docs/research/capturas/arrancada-2026-12-05.png), [menu e câmera](docs/research/capturas/animacoes-2026-12-05.png).
- **Não verificado:** GLB em leitor externo (Blender, Godot); GPU real e fluidez; `prefers-reduced-motion` no navegador; aparência dos clipes de luz tocados por `pose.set`; interruptores de volta e loop na aba "Animação"; telas estreitas.

### Alterado — modelagem

- **Proporções de dois volumes:** a base do para-brisa recuou para 24–36 % do comprimento (`car.dashToAxleMeters` padrão 0,10 → 0,32 m, faixa até 0,6 m e sorteio por carroceria) e a queda do capô virou fração da altura (borda do capô a 52–70 % de H). Antes, todo carro parecia monovolume.
- **Arquétipos do sorteio corrigidos** pelas 28 âncoras do dossiê (Apêndice C.5): hatch WB/L 0,61–0,65, SUV a partir de 0,57, picape até 0,63, balanços dianteiros e inclinação do para-brisa por época.
- **Nariz em quarto de elipse** em perfil (fáscia inclinada) e em planta (frente abaulada); curvatura mínima de 3 cm.
- **Seção em barril** com ombro de 3–6,4 cm por época; a cabine fica recuada do ombro (`greenhouseInset` derivado), como em carros reais.
- **Fáscia proporcional:** para-choque com altura por época (0,17 → 0,30 m) e faróis numa corda da curva da planta, girados para acompanhá-la; lanternas e abertura traseira rebalanceadas; vidro traseiro do hatch nunca mais largo em cima que embaixo; coluna C do hatch mais fina.
- **Sedã:** vidro traseiro a 48°/58° da vertical (era 56°/66°, perfil de fastback extremo).
- **Interior:** volante inclinado na direção certa (a coluna entrava no teto como um poste) e aro com o dobro de segmentos no LOD0; câmera de cabine na altura do olho.

### Adicionado

- **Materiais portados do GLSL Studies:** poeira com canais lavados pela chuva (`base.dirt`, wear/09), disco de freio em ferro fundido (metals/05) e ponteira com óxido de têmpera (thermal/02). Calibração PBR: cromo 0,04, couro 0,64.
- **Migração de receitas:** receitas de versões anteriores da mesma família são atualizadas na importação com o aviso `RECIPE_MIGRATED` (parâmetros novos recebem o padrão); versões futuras continuam rejeitadas.
- **Verificação WebGL versionada:** `tools/capture/` + `scripts/capture.mjs` (Chrome + SwiftShader, sem dependências), com vistas ortográficas e `--hide` para isolar peças.
- `docs/research/dossie-pesquisa.md` (markdown do dossiê) e `docs/IMPLEMENTATION_PLAN.md`.

### Alterado — controles finos, luzes e ponto H (`generatorVersion` 7)

- **Planos 2.4/2.5 refeitos como deformações no estilo DrivAerNet++** ([ADR-14](docs/decisoes/adr-14-deformacoes-carroceria.md)): a primeira versão somava constantes a heurísticas e foi reprovada pelo mantenedor. Agora cada parâmetro é uma deformação suave das funções de seção, com as faixas da tabela do DrivAerNet++: para-lama (`archFlareMeters`, −25…+55 mm, cheio até o vinco e sumindo no ombro, visto pelo interior e pelo detector), espessura das colunas A/B/C (`pillarThicknessPct`, substitui `cPillarInsetMm` e `windshieldInsetMm`), difusor no assoalho com início suave e aletas de 5–8 cm (`diffuserAngleDegrees`), rampa sob o para-choque traseiro com o para-choque, a placa e o escape acompanhando (`rampAngleDegrees`), tampa do sedã inclinada e abaulada (`trunklidAngleDegrees` + `trunklidCurvature`), abaulamento do nariz (`frontBumperCurvature`), mais `frontBumperLengthMm`, `rearWindowLengthMm`, `archClearanceMm` e `beltRiseMm`. O piso do porta-malas sobe em degraus sobre o difusor; vedações e aerofólio seguem a tampa.
- **Plano 3.2 — `lights` v5:** `headlampWidthFrac`, `headlampHeightMm` e `headlampCenterHeightMm` (0 = automático) só encolhem/deslizam o farol dentro do que a fáscia oferece; um farol menor fica ancorado no canto do para-lama e na linha do capô (a grade ocupa o resto), como nos carros reais; `taillampWidthFrac` (0,6–1,5) escala o teto fixo da lanterna e estreita a tampa e o vidro traseiro; DRL `eyebrow`, `four-point` e `light-bar`; LED fino abaixo de 75 mm. **Não feito: `lightBarFront`** (barra de ponta a ponta atravessaria a grade; precisa de um socket próprio e de recorte da grade).
- **Plano 3.4 — `seating` v2:** `seating.hPointHeightMm` (0 = automático), com o ponto H exato mesmo sob teto baixo (almofada e piso resolvidos juntos) e avisos `CAR_HEADROOM` (teto), `CAR_STEERING_REACH` (o volante, preso ao painel, fora do alcance: 280–620 mm acima do quadril) e `CAR_HPOINT_CLASS` (faixa da carroceria, dossiê B.4).
- **Corrigido:** o rack de teto dobrava em cabines de picape com teto abaixo de 0,5 m (achado pelo sorteio de 40 receitas após a mudança de versão); com teto curto o rack usa só os três quadros principais.
- Golden: mudaram de forma `hot-hatch` e `formula-1` (LED fino abaixo de 75 mm) e os 4 presets com alargador (`aventureiro`, `tuner-rx7`, `envelopado`, `hot-hatch`: o alargador some no ombro); sementes de textura mudam com as versões.
- Evidência: `tests/body-morphs.test.ts` (14), `tests/lights-grammar.test.ts` (7), `tests/seating-hpoint.test.ts` (6); mutações comprovadas e reprovadas: ombro sem fase, difusor sem início suave, paredes do porta-malas sem subir, vedação da tampa reta, farol sem ancoragem, largura do farol ignorada, deslocamento do centro ignorado, conserto do rack removido.

### Alterado — rodas (`wheel-set` v4, `generatorVersion` 6)

- **Offset (`wheels.offsetEtMm`, −20…45 mm, padrão 35):** ET menor empurra a roda para fora; o módulo desloca pneu, aro, freio, pivôs e contatos com o chão. Aviso didático `CAR_WHEEL_POKE` quando o pneu sai da lataria; o sorteio fica em ET 28–45 (sem "stance" acidental).
- **Pneu traseiro mais largo (`wheels.staggerMm`, 0–60 mm):** mesmo diâmetro (o flanco mantém a altura em mm); a família calcula a bitola traseira para o pneu largo ficar alinhado ao dianteiro, e as caixas de roda e o assoalho seguem a face interna mais interna. `CAR_TIRES_TOO_WIDE` passa a considerar stagger e ET.
- **Aro `eight-spoke`** (8 raios largos estilo Minilite), com card e ícone `rim-eight`.
- **Disco de freio a 68 % do aro** (era 82 %, dossiê B.3); a pinça acompanha a borda do disco.
- Com os padrões, só discos e pinças mudaram de forma (golden: 152 + 152 peças); sementes de textura mudam com as versões.
- Evidência: `tests/wheels.test.ts` (7 casos; dois comprovados por mutação: sem o deslocamento do ET e sem a bitola traseira, cada um reprova).

### Alterado — perfil do teto (ADR-13, `generatorVersion` 5)

- **Teto com ápice à frente e queda para a traseira:** pontos de controle por carroceria × traseira em `profile.ts` (`ROOF_PROFILE`). O ápice foi de 67–73 % para 47–58 % do comprimento (dossiê C.2: 42–50 %; hatches ficam logo atrás do topo do para-brisa); queda traseira de 0,9 a 7,7 cm conforme o tipo, antes 2,2 cm simétrica.
- **Filetes de Hermite cúbico** nas quinas do teto: C¹ exato (o quadrático anterior deixava salto de inclinação de 0,028 ao lado do arco).
- Sementes de textura mudam com a versão (sub-seed por versão do dono); o preset `abandonado` ganhou molduras nas portas dianteiras (janela maior).
- Evidência: `tests/profile.test.ts` (C¹ nas junções, ápice único em `yRoof`, faixa do dossiê, queda por tipo); capturas laterais de compacto, sedã, SUV e picape.

### Adicionado — rede de segurança (Fase 0)

- **Golden de geometria e materiais** (`tests/golden.test.ts`, `tests/golden/*.json`): hash por peça × preset × LOD (posições quantizadas a 0,1 mm) e dos 3 mapas assados por peça; falha listando preset, LOD e peça. Atualizar só de propósito: `GOLDEN_UPDATE=1`. Comprovado: 1 mm a mais de folga no arco gera 2.822 diferenças.
- **Anti-deriva de docs** (`tests/docs-drift.test.ts`): contagens de parâmetros e presets em README, ROADMAP e ficha conferidas com o código. Comprovado: "71 parâmetros" no README reprova.
- **Medição** (`npx tsx scripts/measure.ts`). Linha de base de 05/12: triângulos LOD0 de 17.008 (retro-ps1) a 35.795 (tuner-rx7, 205 abaixo do orçamento); GLB do carro padrão 5,25 MB; bake a 512 px de 32 ms (lente) a 345 ms (`metal-dark`).

### Corrigido (terceira revisão do mantenedor — farol escamoteável e bloco preto)

- **Farol escamoteável (RX-7) refeito:** era uma caixa preta fixa espetada no bico. Agora a família oferece um bolsão no topo do bico (`LampSocket.retract`, `popupPocketMount`) que é recortado na lataria e nas quinas do capô, como no FD; a tampa é a própria superfície amostrada (rente, mesma sombra e desgaste da pintura), a caixa do pod é na cor da carroceria com moldura escura e projetores duplos, e uma cuba escura fecha o fundo. O conjunto gira num pivô único `headlamps` (`headlamp-hinge`, eixo −x); o ângulo (36–80°) é calculado para a lente ficar vertical e acima da lataria em qualquer bico (cunha ou arredondado). Padrão fechado; interruptor "Abrir Faróis escamoteáveis" na aba Animação, clipe `headlamps_open`, e `lights_low`/`lights_high` abrem os faróis. A fáscia mantém uma fenda com seta e luz de posição.
- **Bloco preto dentro dos faróis:** era a antepara do radiador atravessando o alojamento entre lente e refletor. Ela agora ocupa só o vão atrás da grade, e todo corte de abertura também limpa capô, face interna, vedações e cofre dentro do prisma.
- **Cortador:** faces paralelas ao prisma inteiramente dentro da abertura são removidas (antes ficavam); malha cortada é compactada (sem vértices órfãos nos bounds) e malha não tocada volta intacta.
- **Contrato `NamedPivot`:** emissores de canal de luz podem viajar num pivô com origem própria (nó filho), para acender/apagar por escala.
- Evidência: `tests/popup.test.ts` (7 casos, incluindo a hierarquia no GLB) e teste "nada do cofre entre lente e refletor" em `tests/fitment.test.ts`; os três detectores do pop-up e o da cavidade reprovam quando o defeito é reintroduzido; 140/140 testes, build verde, capturas Chrome + SwiftShader (RX-7 e bico arredondado, aberto e fechado, LOD0/1).

### Corrigido (segunda revisão do mantenedor — encaixe, ADR-12)

- **Faróis e lanternas conformes:** a lente e o alojamento agora seguem a curvatura da lataria (sonda de superfície `createHeightField`, `LampSocket.surface`); a lente é relaxada para ler como um vidro só e o alojamento fecha o vão até a borda do corte. A ótica plana fica atrás do ponto mais raso da lente; refletor em alumínio polido (o cromo-espelho refletia o estúdio escuro).
- **"Moldura em U" preta acima da grade:** era a casca aberta — a estação da ponta do nariz era descartada por "aperto" e sobrava uma costura de 9 mm entre o loft e a tampa frontal; ponta e cauda agora são estações fixas. Também: antepara do radiador e canaleta do capô furavam o nariz/ombro; agora usam `skinTopAt`.
- **Grade embutida:** abertura recortada na frente e grade recuada 1,6 cm (só o lábio da moldura fica saliente); barra cromada limitada à grade; largura nunca invade os faróis.
- **Tampos de contorno sem buracos:** `buildExtrudedOutlineMesh` usa recorte de orelhas em vez de leque do centroide (contornos côncavos ficavam furados).
- **Detector** (`tests/fitment.test.ts`, 9 casos × 19 presets): peças internas/motor dentro da pele e atrás do nariz, sem sobreposição grade × faróis, sem saliência de lâmpadas e grade, sem costura aberta entre loft e tampas. Comprovado: reprova quando o bug da estação da ponta é reintroduzido.

### Corrigido (rodada de revisão do mantenedor)

- **Faróis e lanternas encaixados:** a lataria agora é recortada ao longo do contorno de cada lâmpada (`src/generators/shared/mesh-cut.ts`: corte em prisma com divisão exata dos triângulos na borda, normais/UV interpolados, sem lascas degeneradas) e o módulo `lights` v3 afunda a lâmpada num alojamento de 7 cm, com a lente rente à superfície e refletor cromado no fundo (`LampSocket.flush`, `lampOpenings`). Antes, uma laje plana ficava sobre a frente curva e a lataria a atravessava.
- **Grade × placa × entrada de ar:** a fáscia agora tem faixas verticais. A grade fica só entre o para-choque/placa e o nariz, a placa no topo do para-choque (`frontPlateCenterY`/`rearPlateCenterY`) e a entrada de ar e o difusor sempre abaixo da placa; para-choques curtos dos anos 80 respiram só pela grade.
- **Protuberâncias pretas nas laterais e na frente:** vedações de porta, pisos e anteparas do cofre usavam `largura − constante` e furavam a lateral em barril e o nariz abaulado; agora seguem a pele real (`skinHalfWidthAt`/`minSkinHalfWidth`). Teste `tests/fitment.test.ts` cobre os 19 presets.

### Corrigido

- Cunha escura no para-lama atrás do farol (já existia na v0.3): paredes do cofre, caixas de roda e paredes do porta-malas usavam a largura total e furavam o ombro; agora seguem `innerShoulderX`/`innerShoulderTopY`.
- Borda do capô acima da crista do para-lama.
- Normais do caminho do para-choque calculadas como círculo em cantos elípticos; frisos finos esticados em altura dobravam (`GEOM_WINDING_MISMATCH`).
- Vidros com arestas sub-milimétricas de recorte dobravam o leque de triângulos.
- Documentação: 72 parâmetros (33 próprios + 39 herdados) e 19 presets em README, ROADMAP e ficha.

### Evidência

- `npm test`: 132/132 (8 testes em `tests/design-and-migration.test.ts` e 9 em `tests/fitment.test.ts`); `npm run build` verde.
- Capturas Chrome + SwiftShader dos 19 presets e comparação antes/depois de hatch, sedã, SUV e cabine.

### Não verificado

- Desempenho em GPU real e tempo de bake com os materiais novos (não medido nesta rodada).
- Calibração por blueprint medido (pontos de controle do perfil continuam faixas de projeto, Apêndice C.6).
- Revisão estética do mantenedor.

## 0.3.0 — 04/12/2026

### Adicionado

- **Botão Play/Pause de animação no viewport inferior:** botão na barra inferior esquerda (`shell.ts`) que anima continuamente a abertura/fechamento suave das portas sincronizado com o giro contínuo dos pneus/rodas.
- **Preset "Carro base" e filtros de modelos estilo PropCraft:** `car.base` como primeiro preset neutro; botões de filtro por categoria (`Todos`, `Base e Urbanos`, `Esportivos e Tuning`, `Clássicos e Pioneiros`, `Utilitários e SUVs`, `Especiais e Pista`) e contador `"X de Y"` na aba `Modelos`.
- **Conversíveis, Fórmula 1 e Pioneiro Clássico (1900):** parâmetro `car.roofType` (`hardtop`, `convertible-open`, `convertible-soft`, `targa`, `open-cockpit`) com restrições coerentes por carroceria; frentes `aero-formula` e `vintage-brass`; detalhes estruturais dedicados (capota recolhida + santantônio duplo cromado, arco targa, asa dianteira multi-elemento + airbox + barbatana dorsal + braços de suspensão double-wishbone + asa traseira F1, tampa de radiador em latão + estribos de carruagem).
- **Customização profunda inspirada em Need for Speed e Juiced 2:** estilos de capô (`car.hoodStyle`: original, power-dome, duplo scoop, ventilado tuner, fibra de carbono), saias laterais (`car.sideSkirtStyle`: sem saia, lâmina esportiva, tuner ventilada, fundo plano aero), frisos laterais (`car.moldingStyle`: padrão da época, liso, filete cromado, borracha preta, lâmina esportiva), linhas de caráter (`sculpted`, `channel`), grades (`twin-kidney`, `vintage-vertical`), para-choques (`tuner-splitter`, `vintage-bar`) e aerofólios (`ducktail`, `gt-wing`, `formula-wing`).
- **Mais rodas, pneus, faróis escamoteáveis (RX-7) e escapamentos com corte/recesso no para-choque:** aros `split-spoke`, `deep-dish`, `aero-turbofan` e `wire-classic`; pneu `semi-slick`; farol escamoteável `popup` restrito a frentes compatíveis; escapes `quad-sport` e `jdm-angled` com ponteira chanfrada e **recessos/nichos escuros embutidos com moldura 3D** na saia do para-choque traseiro.
- **Configuração de 6 lugares (`3+3`) coerente:** opção `bench` (`Inteiriço (6 lugares)`) restrita a carrocerias compatíveis (Sedã, Perua, SUV e Picape), unificando a fileira dianteira em um banco corrido contínuo de 3 lugares com 3 encostos de cabeça.
- **Reorganização das abas e seções:** abas renomeadas para `Modelos`, `Carroceria`, `Equipamentos`, `Pintura` e `Animação` com títulos de seção automotivos claros.

### Corrigido

- **Vedação completa dos vãos no cofre do motor e no porta-malas:** adicionadas extensões externas de assoalho (`buildOutboardFloorPair`) à frente e atrás das caixas de roda, paredes laterais das caixas de roda estendidas até o nível do piso (`floorY - 0.004`) e anteparas superiores completas no cofre e porta-malas, eliminando os buracos brancos ao abrir o capô ou o porta-malas.
- **Encostos de cabeça duplicados nos bancos dianteiros:** corrigido o gerador `seating` para produzir 1 encosto centralizado por banco individual (`bucket`/`sport`) e 3 encostos distribuídos quando a fileira dianteira é banco inteiriço (`bench`).

## 0.2.0 — 03/12/2026

### Adicionado

- **Carrocerias e portas:** `car.bodyStyle` (hatch, sedã, perua, SUV, picape) e `car.doorCount` 2/3/4/5 com paridade pela tampa traseira; cards indisponíveis ficam desabilitados com explicação; comandos de edição normalizam 2↔3 e 4↔5 (ADR-11).
- **Animação (ADR-09):** pivôs aninhados (esterço → giro), portas, capô, porta-malas/tampa/caçamba e teto solar como painéis recortados do loft; 7 canais de luz (+ neblina); 14 clipes padrão; GLB com hierarquia de nós e animações; aba "Animação" e comandos `pose.get|set|reset` (pose fora da receita).
- **Qualidade do modelo:** carroceria com ombro, vinco, para-lamas e para-choques por varredura; interior visível (painel, volante, bancos do módulo novo `seating`); vidros recortados (portas, tampa e para-brisa) sem fundo escuro; discos e pinças; DRL; maçanetas e retrovisores em dois estilos; molduras laterais.
- **Pintura e materiais:** 7 acabamentos (brilhante, metálica, perolizada, acetinada, fosca, cromo, camaleão) e 7 envelopamentos por zona; mapas de cor, normal e metallicRoughness; clearcoat, iridescência e emissão; PNG com LZ77 + Huffman fixo (~7×).
- **Sorteio coerente (ADR-10):** ordem de chaves, faixas e pesos por carroceria e época.
- 14 presets (antes 7), `docs/research/vehicle-references.md`, ADR-09, ADR-10, ADR-11.

### Alterado

- `ground.car` `generatorVersion` 2; módulos `wheel-set`, `lights`, `glazing`, `powertrain` v2; orçamento de triângulos 36k/18k/9k.
- Parâmetros do carro: 51 → 68. Comandos: 24 → 27.
- Normal da pintura reduzida (0,3) para o clearcoat não parecer amassado.

### Corrigido durante a implementação

- Para-choque: em balanço curto o grampo da caixa de roda empurrava o início da varredura além do canto e a malha dobrava (`GEOM_WINDING_MISMATCH` em 3 de 200 sorteios); agora o início fica sempre antes do canto.
- Janela de porta dianteira com borda de 1,7 cm invertia a moldura: polígono exato por semiplanos, poda de arestas < 5 cm e recuo seguro.
- O para-brisa era vidro sobre a pintura: faixas e envelopamento atravessavam o vidro; agora é furo na cabine.

### Evidência

- `npm test`: 109/109; `npm run build` verde; `tsc --noEmit` limpo.
- Sondas: 14 presets × 3 LODs sem erro; 200 sorteios × 3 LODs sem erro de geometria; GLB do hatch e da picape lidos por `parseGlb`.
- Capturas WebGL (Chrome + SwiftShader): hatch, sedã e picape fechados e abertos; 6 acabamentos e 2 envelopamentos; aba "Animação".

### Não verificado

- Reprodução dos clipes em um visualizador glTF externo (só `parseGlb`, hierarquia e contagens foram testados).
- Desempenho em GPU real; bake de pintura em 512 px ≈ 330 ms por material no Node.
- Revisão estética do mantenedor.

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
