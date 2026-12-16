# Propostas de customização — Onda 01

Resposta primeiro:

- Hoje o estúdio tem **10 rodas, 5 para-choques (um só para frente e trás), 4 saias, 5 capôs, 6 aerofólios, 2 retrovisores, 3 bancos**. Não tem tipo de porta, volante, painel, console, câmbio nem editor de vinil.
- Os jogos pesquisados oferecem, por categoria, de 3 a 30 opções. O mínimo que propomos (tabela abaixo) fica na mediana ou acima dela.
- São **13 propostas**. Cada uma diz a camada do ADR-01, o parâmetro, o critério de aceite e a onda que consome.
- Onde não achei fonte, o número está marcado como **hipótese**. Fontes: ver [README.md](README.md) (lista [S#]).

Como ler: "hoje" foi contado no código (`src/model/families/ground/car/schema.ts` e `src/model/modules/*.ts`). "Meta" é o mínimo para a categoria ser dada como pronta. "Mediana" vem da coluna de justificativa.

## 1. Metas numéricas por categoria

| Categoria | Hoje | Meta mínima | Justificativa (jogos pesquisados e mundo real) |
| --- | --- | --- | --- |
| Rodas (estilos de face) | 10 | **26** | Menor referência verificada: Wangan 3DX com 26 rodas [S42]; 3DX+ tem 32 [S43]; GT7 tem mais de 130 no jogo todo [S25]. Mediana das duas arcade = 29; meta = o piso (26). |
| Para-choque dianteiro | 5 (compartilhado) | **8** | Por carro: MW2005 5 kits [S4]; CarX (mods) 6–8 [S40]; Juiced 2 PS2 3 [S31]; Wangan 3 conjuntos [S42]. Mediana = 4; meta = teto observado (8), porque o estúdio não tem lista por carro. |
| Para-choque traseiro | 0 separados (5 compartilhados) | **8** | Mesma base. Separar dianteiro de traseiro é pré-requisito (P03). |
| Saias laterais | 4 | **6** | CarX (mods) 5–8 [S40]; MW2005 uma saia por kit, 5 kits [S4]. Mediana = 6. |
| Capôs (formas-base) | 5 | **12** | MW2005 tem cerca de 20 capôs, com cerca de 12 bases nomeadas e o resto variantes de carbono [S5]; UG2 tem 28 [S3]; CarX (mods) 6 [S40]; Wangan 3 [S42]. Mediana das quatro = 13; meta 12 porque carbono é acabamento, não forma. |
| Aerofólios | 6 | **12** | Taxonomia do mundo real tem 13 tipos (lábio, rabo de pato, rabo de baleia, bandeja, pedestal, asa GT, pescoço de cisne, multielemento, drift, fórmula, teto, ativo) [S51][S65][S66]. INFINITY tem 4 asas GT [S44]. Meta = 12 dos 13. |
| Para-lamas e kit largo | 0 tipos (1 slider) | **4 tipos** | UG2 tem 4 kits largos [S3]; GT7 e FH5 oferecem kit largo só em alguns carros [S19][S27]. Tipos: nenhum, extensão moldada, sobrepara-lama aparafusado, kit largo moldado. |
| Retrovisores | 2 | **8** | Taxonomia real: haste de porta, aerodinâmico, de para-lama, bala, pescoço de cisne, haste de corrida, fórmula, caminhão [S49][S69][S70]. Nenhum dos 17 jogos publica contagem (lacuna); meta vem do mundo real. |
| Ponteiras de escapamento | 5 layouts, 1 formato | **5 layouts + 6 formatos** | Formatos reais: corte reto, corte diagonal 15–30°, borda enrolada, parede dupla, oval, retangular [S54]. UG2 e Heat têm categoria própria de escapamento, sem contagem [S1][S14]. |
| Pneus | 4 bandas + 1 faixa branca | **6 bandas + 3 flancos** | Bandas: rua, semi-slick, slick, drag radial, todo-terreno, lama [S61][S62]. Flancos: liso, faixa branca, letras brancas em relevo [S63][S64]. |
| Bancos | 3 | **6** | Real: banco corrido, concha, esportivo, concha de corrida fixa, concha alta com furos de cinto, banco de suspensão [S58]. Juiced 2 troca bancos [S30]; MCLA tem categoria de bancos [S32]. |
| Volantes | 0 escolhíveis | **6** | Real: 3 raios, 4 raios, aro fino de madeira (400–500 mm), fundo chato, competição com botões, yoke [S77][S78]. MCLA e Juiced 2 trocam volante [S30][S32]. |
| Painéis | 0 escolhíveis (5 por era, automático) | **6** | Real: plano madeira/cromo, acolchoado, analógico, digital 1980, LCD/TFT, cockpit virtual [S55]. |
| Consoles e câmbios | 0 | **3 consoles + 6 câmbios** | Câmbios reais: alavanca de piso, coluna, painel, seletor rotativo, botões, aletas no volante [S56]. Console: túnel completo, mínimo, braço central [S57] (hipótese: 3 variantes). |
| Tipos de porta | 0 | **8** | Convencional, suicida, asa de gaivota, tesoura, borboleta, diedro, deslizante, canopy — todos achados em [S47]. Falcon e swan ficam como extra. |
| Vinil: camadas | 0 (1 enum) | **1.000** | Mediana dos limites achados = 1.000 (11 jogos: 1, 20, 20, 80, 500, 1.000 ×3, 2.000, 3.000 ×2) [S6][S10][S11][S15][S17][S21][S22][S28][S30][S36][S39]. |
| Vinil: recursos | 0 | **8** | Camadas, grupos, espelho em um clique, máscara, texto, formas, importar SVG/PNG, projeção por zona. Detalhe por jogo na [matriz](matriz-jogos.md). |

Regra de leitura: meta é **mínimo**, não teto. Mais opções só entram se cada uma passar no critério de aceite da proposta.

## 2. Propostas

Convenções:

- Toda escolha de parte é `type: 'part'` e aparece como grade de cards com miniatura (ADR do projeto).
- Toda opção vira comando em `src/agent/commands.ts`, com teste de sucesso e de erro.
- Mudar geometria sobe o `generatorVersion` da família e, se o módulo mudou, a versão do módulo (regra do AGENTS.md).
- IDs e rótulos são genéricos. Nenhuma marca de peça.

### P01 — Retrovisores variados (onda 02)

- **Camada:** família `car.*`. Hoje `car.mirrors` (bool) e `car.mirrorStyle` (2 valores) já são `car.*`.
- **Parâmetros:**
  - `car.mirrorStyle` de 2 para 8 valores: `classic-box`, `aero-capsule`, `fender-round`, `bullet`, `swan-neck`, `racing-stalk`, `formula-pod`, `truck-arm`.
  - novo `car.mirrorMount`: `door`, `fender`, `a-pillar`. Fonte do contexto histórico: [S49].
  - novo `car.mirrorFold` (slider 0–100 %, dobrado = espelho junto à porta). Hipótese: pose dobrada por inferência; fold existe desde os anos 2000 [S49].
  - mantém `mirrorYawDegrees`, `mirrorShiftForwardMm`, `mirrorShiftUpMm` (ADR-19).
- **Medidas-guia** (ver [mundo-real.md](mundo-real.md) §4): haste de corrida 110×50 mm de vidro [S70]; bala com vidro de 3,5″ (89 mm) [S69]; pescoço de cisne com cabeça de 4″ [S69].
- **Critério de aceite:** (1) cada estilo tem teste de limites dentro da faixa do `catalogo.json`; (2) todo estilo respeita yaw/forward/up do ADR-19; (3) o espelho do lado esquerdo é espelhado exatamente do direito (teste de simetria); (4) o retrovisor não ultrapassa 250 mm além da largura do carro (limite de [S72], fraco, só aviso didático).
- **Combinações sem sentido:** `fender` em carro `modern` sem porta recuada gera aviso; `truck-arm` em `hatch` gera aviso (hipótese).

### P02 — Aberturas: capô, trava e pinos (onda 03)

- **Camada:** família `car.*`.
- **Parâmetros:** `car.hoodLatch` (`none`, `hood-pins`, `strap`, `bonnet-clips`; hipótese sobre os nomes, pino de capô existe no GT7 [S27]); `car.hoodPinCount` (2 ou 4; hipótese).
- **Critério de aceite:** o capô, a tampa traseira e as portas saem do mesmo desenho de recorte (ADR-12); abrir/fechar não deixa vão visível na pose fechada (teste de sobreposição de caixas). Se a ficha da família não definir a folga de painel, registrar a lacuna na ficha antes. Teste: cada abertura tem pivô nomeado na origem.
- **Nota:** o desenho das aberturas unificadas é a própria Onda 03. Este item só garante que travas e pinos entram no mesmo mecanismo.

### P03 — Para-choque dianteiro e traseiro separados (onda 04)

- **Camada:** família `car.*`.
- **Parâmetros:** troca `car.bumperStyle` por `car.frontBumperStyle` e `car.rearBumperStyle`, 8 valores cada. Sugestão: `body-color`, `black-plastic`, `chrome`, `vintage-bar`, `sport-lip`, `splitter-canards`, `track-aggressive`, `rally-skid-plate` (os 4 últimos são formas novas; nomes genéricos).
- **Extras opcionais (itens próprios):** `car.frontLipLengthMm` (0–76 mm; limite de regulamento [S53]), `car.canardCount` (0, 2, 4; até 4 por regra [S53]), `car.rearDiffuserStyle` (sem, rampa, aletas). Aletas já existem em `buildDiffuserStrakes`.
- **Migração:** `migrateRecipe` leva o valor antigo de `bumperStyle` para os dois novos (`tuner-splitter` → `splitter-canards` na frente e `sport-lip` atrás; hipótese de mapeamento, registrar no ADR).
- **Critério de aceite:** (1) receita antiga carrega e produz a mesma silhueta frontal; (2) projeção frontal ≤ 76 mm no preset de rua (valor de [S53]); (3) 8 + 8 estilos passam no teste de exportação GLB; (4) determinismo: mesma seed, mesma malha.

### P04 — Saias laterais (onda 04)

- **Camada:** família `car.*`.
- **Parâmetros:** `car.sideSkirtStyle` de 4 para 6: acrescenta `sill-lip` (lábio sob a soleira, 10–40 mm, hipótese) e `running-board` (estribo, 100–160 mm, hipótese). Hoje: `none`, `sport-blade`, `tuner-vented`, `wide-aero`.
- **Critério de aceite:** (1) folga ao solo da saia ≥ 76 mm no preset de rua (limite SCCA [S53]); (2) saia nunca fica abaixo do ângulo de rampa `car.rampAngleDegrees` (teste geométrico); (3) estribo só em `suv` e `pickup` (regra de disponibilidade por `bodyStyle`).

### P05 — Aerofólios (onda 04)

- **Camada:** família `car.*`.
- **Parâmetros:** `car.spoiler` de 6 para 12 valores: mantém `none`, `roof-lip`, `ducktail`, `wing`, `gt-wing`, `formula-wing`; acrescenta `whale-tail`, `tea-tray`, `pedestal`, `swan-neck`, `multi-element`, `drift-wing`. Novos sliders: `car.wingHeightMm`, `car.wingAngleDegrees` (0–15°, hipótese vinda de guia de loja [S66][S67]) e `car.wingEndplateStyle` (`none`, `small`, `large`).
- **Fonte dos tipos:** [S51] (rabo de pato 1973, rabo de baleia 1973–75, bandeja ~1978), [S65] (lábio, rabo de pato, pedestal, asa GT, pescoço de cisne), [S67] (pescoço de cisne com apoios), [S68] (asas GT).
- **Critério de aceite:** (1) asa não excede a largura do carro com chapas (regra [S53]: largura da asa ≤ largura da carroceria); (2) altura da asa acima do teto ≤ 76 mm no preset `street` (3 pol. em [S53], faixa Enthusiast), com ressalva em hatch; (3) cada tipo tem pivô nomeado `spoiler.*` na origem.
- **Combinação sem sentido:** `whale-tail` e `tea-tray` só em eras `sixties`–`eighties` (datas em [S51]); `drift-wing` só em eras `nineties`+ (hipótese).

### P06 — Para-lamas e kit largo (onda 04)

- **Camada:** família `car.*`; a revalidação de rodas usa o módulo `wheels` por **override que estreita** (ADR-01).
- **Parâmetros:** `car.fenderFlareStyle` (`none`, `molded-extension`, `bolt-on-overfender`, `riveted-overfender`, `molded-widebody`); `car.frontFlareMm` e `car.rearFlareMm` separados (hoje `car.archFlareMeters` é um só). Faixa-guia: 20–50 mm por lado para sobrepara-lama [S73]; kit largo completo 40–80 mm por lado [S73] (fonte fraca, loja).
- **Critério de aceite:** (1) trocar o kit largo revalida `wheels.offsetEtMm` e `wheels.tireWidthMm` (roda nunca fica para dentro do arco: fórmula de saliência = largura × 25,4 / 2 − ET [S74]); (2) frente e traseira podem ter larguras diferentes; (3) rebites têm contagem e posição determinísticas.
- **Referência de comportamento:** no GT7 o kit largo não é reversível e não vale para todo carro [S27]; no FH5 só alguns carros têm kit largo [S19].

### P07 — Rodas (onda 04)

- **Camada:** módulo `wheels.*` (hoje `wheels.rimStyle` tem 10 valores). Bump de versão do módulo e de `generatorVersion` das famílias consumidoras.
- **Parâmetros:**
  - `wheels.rimStyle` de 10 para 26: acrescenta 16 desenhos de face fixos: `three-spoke`, `four-spoke`, `y-spoke`, `star-spoke`, `double-spoke`, `five-double-spoke`, `split-double-spoke`, `directional-spoke`, `cross-spoke`, `slotted-spoke`, `coarse-mesh`, `ring-lattice`, `rally-steel`, `full-wheel-cover`, `aero-disc`, `solid-disc`. Estilos com número de raios variável continuam usando `wheels.spokeCount`. As categorias vêm de [S60]; a geometria exata de cada desenho é **hipótese** (ver `catalogo.json`).
  - novo `wheels.construction`: `monoblock`, `two-piece`, `three-piece` (parafusos visíveis no lábio; 2 peças com centro parafusado ou soldado, 3 peças com rebites) [S59][S60].
  - novo `wheels.rimWidthJ` (6–12 J; hipótese de faixa vinda de guias de loja [S74]).
  - novo `wheels.faceProfile`: `flat`, `concave`, `deep-concave` (depende de largura e offset [S74]).
- **Critério de aceite:** (1) diâmetro externo do conjunto roda+pneu bate com a fórmula `aro + 2 × (largura × perfil / 100) / 25,4` (conferido em [S61]: 325/50R15 = 27,8 pol.); (2) contagem de estilos ≥ 26; (3) cada estilo exporta GLB dentro do orçamento por LOD; (4) lábio profundo só aparece se `rimWidthJ` e `offsetEtMm` permitirem (override que estreita).

### P08 — Pneus (onda 04)

- **Camada:** módulo `wheels.*`.
- **Parâmetros:** `wheels.treadPattern` de 4 para 6 (acrescenta `drag-radial` e `mud-terrain`); novo `wheels.sidewallMarking`: `plain`, `white-stripe`, `raised-white-letters` (o `whitewall` atual migra para `white-stripe`); novo `wheels.fitment`: `normal`, `stretched` (largura do pneu menor que a do aro; guia: dentro de 1–2 pol. [S74]).
- **Medidas:** pneu de arrancada 40–60 de perfil [S61]; todo-terreno 65–75 [S62]; vazio da banda de lama 35–45 % contra 15–25 % do todo-terreno [S62]. Marcações brancas são só estética [S63].
- **Critério de aceite:** (1) altura do flanco = largura × perfil/100 (exemplo 225/45 = 101,25 mm [S63]); (2) `stretched` sempre mantém largura do pneu ≥ largura do aro − 2 pol. (regra [S74]); (3) migração de `whitewall`.

### P09 — Escapamento (onda 04)

- **Camada:** módulo `powertrain.*` (hoje `exhaustLayout` com 5 valores e `exhaustTipDiameterMm`).
- **Parâmetros:** novo `powertrain.exhaustTipShape` (`round`, `slant-cut`, `rolled-edge`, `double-wall`, `oval`, `rectangular`) [S54]; novo `powertrain.exhaustTipFinish` (`polished`, `burnt`) [S54]; ângulo do corte diagonal 15–30° [S54].
- **Critério de aceite:** (1) diâmetro de saída respeita o par entrada→saída de [S54] (ex.: 2,25–2,5 pol. de entrada gera 3–4 pol. de saída); (2) quádrupla usa 4 pol. no máximo no preset de rua (hipótese, base [S54]); (3) todo formato tem teste de silhueta distinta.

### P10 — Interior selecionável (onda 05)

- **Camada:** novo **módulo `cockpit`** (já proposto em `docs/research/catalogo-pecas/ANALISE.md` §3.5) mais `seating.*` existente.
- **Parâmetros:**
  - `seating.frontStyle` de 3 para 6: banco corrido, concha, esportivo, concha de corrida fixa, concha alta com furos de cinto, suspensão [S58].
  - `cockpit.steeringWheelStyle` (6): `three-spoke`, `four-spoke`, `thin-wood-rim`, `flat-bottom`, `competition`, `yoke`; diâmetros-guia: moderno 350–395 mm, esportivo compacto 340–350, alta performance 292–330 [S77].
  - `cockpit.dashboardStyle` (6, mais `auto` por era): plano madeira/cromo, acolchoado, analógico, digital anos 80, LCD/TFT, cockpit virtual [S55].
  - `cockpit.shifterStyle` (6): alavanca de piso, coluna, painel, rotativo, botões, aletas [S56].
  - `cockpit.consoleStyle` (3): túnel completo, mínimo, braço central [S57].
- **Questão aberta para ADR:** como o cockpit sabe se o carro é elétrico (piso plano) sem importar o `powertrain`? Resposta provável: a composição em `composeVehicleSchema` passa um valor derivado. Registrar.
- **Critério de aceite:** (1) painel `auto` reproduz o desenho por era de hoje (teste de regressão); (2) o volante respeita o diâmetro da faixa do `catalogo.json`; (3) cada peça do interior entra no corte (cutaway) da Onda 05.

### P11 — Tipos de porta (onda 06)

- **Camada:** família `car.*` (`car.doorType`), com pivôs nomeados. Um módulo só se outra família precisar (hipótese). **Exige ADR** para o contrato de pivôs e animação de abertura.
- **Valores:** `conventional`, `suicide`, `gull-wing`, `scissor`, `butterfly`, `dihedral`, `sliding`, `canopy` (8). Extras: `falcon-wing`, `swan` [S47].
- **Eixos de dobradiça** (fonte [S47] salvo indicação): suicida — borda traseira, abre para trás; asa de gaivota — borda superior do teto, eixo horizontal; tesoura — dobradiça fixa na frente, gira para cima em eixo horizontal perpendicular ao comprimento; borboleta — eixo diagonal na coluna A, sobe e abre para fora; diedro — tesoura que também se afasta; deslizante — trilho; canopy — teto e para-brisa sobem juntos.
- **Ângulos de abertura:** só fonte secundária (tesoura 90–130°, borboleta 70–85° [S48], fraca); marcar como **hipótese**.
- **Critério de aceite:** (1) cada tipo tem pivô nomeado na origem do nó; (2) pose aberta não atravessa o solo nem o teto (teste geométrico); (3) a abertura recorta o vidro e o painel pelo mesmo caminho (Onda 03); (4) `doorCount` continua valendo.

### P12 — Editor de vinil (onda 07)

- **Camada:** `base.*` (toda família é pintável). Hoje só existe `base.wrapPattern` (enum).
- **Parâmetros:** o schema **não tem tipo de lista** (`ParameterKind` = float, int, enum, bool, color, part). Camadas precisam de um **ADR de "valor estruturado"** antes do código. Escopo mínimo: lista de camadas com forma, cor, posição, escala, rotação, espelho, grupo, zona-alvo (capô, teto, lados, para-choques, aerofólio).
- **Limites-guia:** 3.000 camadas por lado e por capô/teto, 1.000 por para-choque e asa, 12.000 no total no Forza Motorsport 2023 [S22]; mediana geral 1.000 [S6][S10][S11][S15][S17][S21][S22][S28][S30][S36][S39].
- **Recursos mínimos (8):** camadas, grupos, espelho em um clique (no Forza não existe um clique, só atalhos [S23]), máscara, texto, formas, importar SVG/PNG (o GT7 aceita SVG de até 15 KB [S28]), projeção por zona.
- **Critério de aceite:** (1) a receita guarda o vinil e recarrega idêntico; (2) o bake (ADR-02) leva o vinil para a textura do GLB; (3) 1.000 camadas assam em tempo dentro do orçamento definido no ADR (valor a medir; hipótese); (4) espelho lado a lado gera simetria exata.

### P13 — Padrões de interface (todas as ondas de UI)

Nenhum dos 17 jogos tem fonte de que usa câmera automática, antes/depois ou aleatório por categoria. Os itens abaixo são **hipóteses de design**, não cópia de jogo.

| Padrão | Proposta | Camada | Critério de aceite |
| --- | --- | --- | --- |
| Câmera vai para a peça | Ao abrir uma categoria, a câmera enquadra os limites das partes dela (`boundsForParts` já existe em `src/core/part-bounds.ts`) | UI cliente de comando `camera.focusCategory` (novo) | Teste: para cada categoria a caixa de limites cabe no enquadramento; transição ≤ 600 ms (hipótese). |
| Antes e depois | Botão que alterna a receita atual e a anterior à última mudança | comando `recipe.compare` (novo) | Teste: segurar mostra a versão anterior; soltar volta; histórico de desfazer intacto. |
| Aleatório por categoria | Dado ao lado do título da categoria chama `recipe.randomize` com `group` (o comando já aceita `group` e `owner`) | comando existente | Teste: só os parâmetros da categoria mudam; mesma seed, mesmo resultado. |
| Prévia ao vivo | Passar o mouse num card aplica a opção sem confirmar | comando `recipe.preview` (novo) | Teste: sair do card restaura a receita; nenhum item entra no histórico. |

## 3. Ordem sugerida

1. P01 (onda 02).
2. P02 (onda 03).
3. P03 a P09 (onda 04), nesta ordem: P03, P04, P05, P06, P07, P08, P09. P07 mexe no módulo `wheels`, então vem depois de P06 (revalidação de rodas).
4. P10 (onda 05).
5. P11 (onda 06).
6. P12 (onda 07). Precisa do ADR de valor estruturado antes.
7. P13 em paralelo, em qualquer onda de UI.

## 4. Riscos e lacunas

- Meta de rodas, para-choques e capôs usa a contagem **global** dos jogos, não por carro. É uma aproximação (cada carro do estúdio é só um conjunto de parâmetros).
- Faixas de altura de coifa, estribo, rabo de pato e lábio sob a soleira são **hipótese**.
- Contagem de FH4, FH5 por carro, camadas do UG2, contagens de Heat e Unbound: sem fonte confirmada (ver matriz).
- Fontes de lojas (APR, CJ Pony Parts, eBay) podem mudar; usar como ordem de grandeza.
- Fandom e Forza Support retornaram erro direto; li por resumo de busca. Marquei como "via busca".
