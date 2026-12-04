# Changelog

Histórico factual. Formato: data, o que mudou, evidência.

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
